
const Token = require('../models/Token');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const { generateTokenId } = require('../utils/generateToken');
const {
  ACTIVE_STATUSES,
  dayRange,
} = require('../utils/calculateWaitingTime');
const queueService = require('./queueService');
const notificationService = require('./notificationService');
const DoctorSchedule = require('../models/DoctorSchedule');
const EmergencyCase = require('../models/EmergencyCase');

const MAX_BOOKING_WINDOW_DAYS = 7;
const HOSPITAL_TIME_ZONE = 'Asia/Kolkata';

const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Get today's date according to hospital timezone (IST).
const getHospitalToday = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: HOSPITAL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

// Add calendar days without UTC timezone shifting.
const addCalendarDays = (dateString, days) => {
  const [year, month, day] = dateString.split('-').map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + days)
  );

  return date.toISOString().slice(0, 10);
};

/**
 * Book a token without selecting an appointment time slot.
 * Patient: books for themselves.
 * Receptionist: books for patients and creates walk-in tokens.
 */
const book = async (
  {
    patientId,
    doctorId,
    departmentId,
    appointmentDate,
    symptoms,
    priority,
    isWalkIn,
  },
  actor
) => {
  // Only patients and receptionists can generate tokens.
  if (!['patient', 'receptionist'].includes(actor?.role)) {
    throw httpError(403, 'You are not allowed to book tokens');
  }

  if (!patientId || !doctorId || !departmentId || !appointmentDate) {
    throw httpError(
      400,
      'Patient, department, doctor and date are required'
    );
  }

  // Validate appointment date using hospital-local calendar date.
  const asDay = String(appointmentDate).slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(asDay)) {
    throw httpError(400, 'Appointment date is not valid');
  }

  const when = new Date(`${asDay}T00:00:00.000Z`);

  if (
    Number.isNaN(when.getTime()) ||
    when.toISOString().slice(0, 10) !== asDay
  ) {
    throw httpError(400, 'Appointment date is not valid');
  }

  const today = getHospitalToday();

  // Seven calendar days including today.
  const latest = addCalendarDays(
    today,
    MAX_BOOKING_WINDOW_DAYS - 1
  );

  if (asDay < today) {
    throw httpError(400, 'Appointment date cannot be in the past');
  }

  if (asDay > latest) {
    throw httpError(
      400,
      `Appointments can only be booked within the next ${MAX_BOOKING_WINDOW_DAYS} days`
    );
  }

  // QTrack hospital remains closed every Sunday.
  if (when.getUTCDay() === 0) {
    throw httpError(
      409,
      'Hospital is closed on Sundays. Please select another date.'
    );
  }

  const patient = await Patient.findById(patientId);

  if (!patient) {
    throw httpError(404, 'Patient not found');
  }

  // Patients can only book tokens for themselves.
  if (
    actor.role === 'patient' &&
    String(patient.userId) !== String(actor._id)
  ) {
    throw httpError(403, 'You can only book tokens for yourself');
  }

  const doctor = await Doctor.findById(doctorId);

  if (!doctor) {
    throw httpError(404, 'Doctor not found');
  }

  if (!doctor.isAvailable) {
    throw httpError(409, `${doctor.name} is not available`);
  }

  const department = await Department.findById(departmentId);

  if (!department || !department.isActive) {
    throw httpError(
      409,
      'Department is not accepting appointments'
    );
  }

  if (String(doctor.departmentId) !== String(departmentId)) {
    throw httpError(
      400,
      'Doctor does not belong to that department'
    );
  }

 // Only approved leave blocks new bookings.
// Older leave records without approvalStatus remain treated as approved.
const doctorLeave = await DoctorSchedule.findOne({
  doctorId: doctor._id,
  scheduleType: 'leave',
  leaveDate: asDay,
  isActive: true,
  $or: [
    { approvalStatus: 'approved' },
    { approvalStatus: { $exists: false } },
  ],
});

  if (doctorLeave) {
    throw httpError(
      409,
      `${doctor.name} is not available on this date because they are on leave`
    );
  }

  // Enforce the doctor's regular working days.
  // Find the doctor's active regular schedule for the selected day.
const schedule = await DoctorSchedule.findOne({
  doctorId: doctor._id,
  scheduleType: 'regular',
  dayOfWeek: when.getUTCDay(),
  isActive: true,
});

// Do not allow booking without an active working schedule.
if (!schedule) {
  throw httpError(
    409,
    `${doctor.name} does not have an active schedule for this day`
  );
}
  // Check whether the patient already has an active normal token.
const duplicate = await Token.exists({
  patientId,
  status: { $in: ACTIVE_STATUSES },
  priority: 'normal',
});

if (duplicate) {
  throw httpError(
    409,
    'This patient already has an active token'
  );
}

  // Emergency tokens are created only after clinical assessment.
  const effectivePriority = 'normal';

  // Only Receptionist can generate walk-in tokens.
  const walkIn =
    actor.role === 'receptionist' && Boolean(isWalkIn);

  // Concurrent bookings can compute the same next number.
  // Retry if a unique-index clash occurs.
  let token;
  let tokenId;

  for (let attempt = 0; attempt < 8 && !token; attempt += 1) {
    tokenId = await generateTokenId(
      department.name,
      asDay
    );

    try {
      token = await Token.create({
        tokenId,
        patientId,
        departmentId,
        doctorId,
        appointmentDate: when,
        symptoms: symptoms || '',
        priority: effectivePriority,
        status: 'waiting',
        isWalkIn: walkIn,

        // Walk-in patients are already present at the hospital.
        arrivalAt: walkIn ? new Date() : null,
        arrivalStatus: walkIn ? 'on_time' : null,
        priorityPreserved: walkIn ? true : null,
        lateArrivalPriority: false,
        checkedInBy: walkIn
          ? actor.name || actor.email || 'Reception'
          : '',
      });
    } catch (error) {
      // The database unique index catches simultaneous patient bookings.
        if (
          error.code === 11000 &&
          (
            error.keyPattern?.patientId ||
            error.message?.includes('one_active_normal_token_per_patient')
          )
        ) {
          throw httpError(
            409,
            'This patient already has an active token'
          );
        }

        // Retry only when the generated token ID collides.
        if (error.code !== 11000 || attempt === 7) {
          throw error;
        }

      await new Promise((resolve) =>
        setTimeout(resolve, 15 + Math.random() * 40)
      );
    }
  }

  if (!token) {
    throw httpError(
      500,
      'Unable to generate token. Please try again.'
    );
  }

  // Immediately calculate queue position and estimated waiting time.
  const queue = await queueService.recalculate(
      token.doctorId,
      when
    );

  const mine = queue.find(
    (entry) => String(entry.id) === String(token._id)
  ) || {
    queuePosition: 1,
    estimatedWaitingTime: 0,
  };

  // Notify the patient about the new token and check-in requirement.
await notificationService.notifySafe(patient.userId, {
  tokenId,
  title: 'Token booked successfully',
  message: `${tokenId} with ${doctor.name} (${department.name}) on ${asDay}. Queue position ${mine.queuePosition}, estimated wait ${mine.estimatedWaitingTime} min. Please report to reception on your appointment date for check-in. Your consultation can start only after the receptionist confirms your arrival.`,
  type: 'booking',
});

  return {
    ...token.toObject(),
    ...mine,
  };
};

/**
 * List tokens according to the logged-in user's role.
 */
const list = async (filters = {}, actor) => {
  const query = {};

  if (filters.departmentId) {
    query.departmentId = filters.departmentId;
  }

  if (filters.doctorId) {
    query.doctorId = filters.doctorId;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  const day = filters.date || filters.appointmentDate;

  if (day) {
    query.appointmentDate = dayRange(day);
  }

  if (['receptionist', 'superadmin'].includes(actor?.role)) {
    // Receptionist and Super Admin can view hospital tokens.
  } else if (actor?.role === 'doctor') {
    // Doctor can view only their own tokens.
    const doctor = await Doctor.findOne({
      user: actor._id,
    }).select('_id');

    if (!doctor) {
      throw httpError(404, 'Doctor profile not found');
    }

    query.doctorId = doctor._id;
  } else if (actor?.role === 'patient') {
    // Patient can view only their own tokens.
    const patient = await Patient.findOne({
      userId: actor._id,
    }).select('_id');

    if (!patient) {
      throw httpError(404, 'Patient profile not found');
    }

    query.patientId = patient._id;
  } else {
    throw httpError(403, 'You are not allowed to view tokens');
  }

  return Token.find(query)
    .populate('patientId', 'fullName phone')
    .populate('doctorId', 'name specialization')
    .populate('departmentId', 'name')
    .sort({ createdAt: -1 });
};

const getById = async (id) => {
  const token = await Token.findById(id)
    .populate('patientId', 'fullName phone userId')
    .populate('doctorId', 'name')
    .populate('departmentId', 'name');

  if (!token) {
    throw httpError(404, 'Token not found');
  }

  return token;
};

const myQueue = async (userId) => {
  const patient = await Patient.findOne({ userId });

  if (!patient) {
    return [];
  }

  // Find the patient's active tokens.
  const activeTokens = await Token.find({
    patientId: patient._id,
    status: { $in: ACTIVE_STATUSES },
  }).select('doctorId appointmentDate');

  // Recalculate each doctor's queue only once per date.
  const processedQueues = new Set();

  for (const token of activeTokens) {
    if (!token.doctorId || !token.appointmentDate) {
      continue;
    }

    const dateKey = new Date(
      token.appointmentDate
    ).toDateString();

    const queueKey = `${token.doctorId}_${dateKey}`;

    if (processedQueues.has(queueKey)) {
      continue;
    }

    processedQueues.add(queueKey);

    await queueService.recalculate(
      token.doctorId,
      token.appointmentDate
    );
  }

  // Return the latest token information.
  return Token.find({
    patientId: patient._id,
  })
    .populate('doctorId', 'name')
    .populate('departmentId', 'name')
    .sort({ appointmentDate: 1 });
};

/** start | complete | cancel */
const updateStatus = async (token, { action, actor }) => {
  if (!['start', 'complete', 'cancel'].includes(action)) {
    throw httpError(
      400,
      'Action must be start, complete or cancel'
    );
  }

  const doctor = await Doctor.findById(token.doctorId);

  const isDoctor =
    doctor && String(doctor.user) === String(actor._id);

  const isReceptionist = actor.role === 'receptionist';

  const patient = await Patient.findById(token.patientId);

  const isOwner =
    patient && String(patient.userId) === String(actor._id);

  // Only the assigned doctor can start or complete consultations.
// Receptionist, assigned doctor, or token owner can cancel.
if (action === 'cancel') {
  if (!(isReceptionist || isDoctor || isOwner)) {
    throw httpError(403, 'Not allowed to cancel this token');
  }
} else {
  if (!isDoctor) {
    throw httpError(
      403,
      'Only the assigned doctor can manage consultations'
    );
  }
}

// Ordinary patients must be checked in by reception first.
// Emergency tokens are generated only after clinical assessment.
if (action === 'start') {
  if (
    token.priority !== 'emergency' &&
    !token.arrivalAt
  ) {
    throw httpError(
      409,
      'Patient must be checked in by the receptionist before consultation can start'
    );
  }
}

  if (
    action === 'cancel' &&
    !['waiting', 'in_progress', 'missed'].includes(token.status)
  ) {
    throw httpError(
      409,
      `A ${token.status} token cannot be cancelled`
    );
  }
  // Prevent starting future appointments.
if (action === 'start') {
  const appointmentDay = new Intl.DateTimeFormat('en-CA', {
    timeZone: HOSPITAL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(token.appointmentDate));

  if (appointmentDay > getHospitalToday()) {
    throw httpError(
      409,
      'This appointment cannot be started before its scheduled date.'
    );
  }
}

  if (action === 'start' && token.status !== 'waiting') {
  throw httpError(
    409,
    'Only waiting tokens can be started'
  );
}

  if (
    action === 'complete' &&
    token.status !== 'in_progress'
  ) {
    throw httpError(
      409,
      'Only an in-progress consultation can be completed'
    );
  }

  // Prevent starting another consultation while one is active.
  if (action === 'start') {
    const currentPatient = await Token.findOne({
      _id: { $ne: token._id },
      doctorId: token.doctorId,
      appointmentDate: dayRange(token.appointmentDate),
      status: 'in_progress',
    });

    if (currentPatient) {
      throw httpError(
        409,
        'Another patient is already in consultation. Complete that consultation first.'
      );
    }
  }

  const now = new Date();

  if (action === 'start') {
  token.status = 'in_progress';
  token.startedAt = now;
  token.queuePosition = 1;
  token.estimatedWaitingTime = 0;

  // Calculate actual waiting time from first check-in.
  // Rejoined patients are excluded because their original
  // prediction was recorded before they missed their turn.
  if (
    token.arrivalAt &&
    token.predictedWaitingTime !== null &&
    token.predictedWaitingTime !== undefined &&
    token.arrivalStatus !== 'rejoined'
  ) {
    token.actualWaitingTime = Math.max(
      0,
      Math.round((now - new Date(token.arrivalAt)) / 60000)
    );

    token.waitingTimeError = Math.abs(
      token.predictedWaitingTime - token.actualWaitingTime
    );
  }
} else if (action === 'complete') {
    token.status = 'completed';
    token.completedAt = now;

    token.consultationDuration = token.startedAt
      ? Math.max(
          1,
          Math.round((now - token.startedAt) / 60000)
        )
      : 1;

    token.estimatedWaitingTime = 0;
  } else {
    token.status = 'cancelled';
    token.cancelledAt = now;
    token.estimatedWaitingTime = 0;
  }

  await token.save();

  // Recalculate the remaining queue.
  const queue = await queueService.recalculate(
    token.doctorId,
    token.appointmentDate
  );

  const copy = {
    start: {
      title: 'Consultation started',
      message: `Your turn has arrived. ${doctor?.name || 'Your doctor'} has started your consultation for token ${token.tokenId}.`,
      type: 'consultation_started',
    },
    complete: {
      title: 'Consultation completed',
      message: `Your consultation for token ${token.tokenId} is complete.`,
      type: 'consultation_completed',
    },
    cancel: {
      title: 'Token cancelled',
      message: `Token ${token.tokenId} has been cancelled.`,
      type: 'token_cancelled',
    },
  }[action];

  // Keep a linked emergency case in step with its queue token.
  if (token.priority === 'emergency') {
    const caseUpdate = {
      start: {
        status: 'under_treatment',
      },
      complete: {
        status: 'completed',
        closedAt: now,
      },
      cancel: {
        status: 'cancelled',
        closedAt: now,
      },
    }[action];

    await EmergencyCase.updateOne(
      { tokenId: token.tokenId },
      { $set: caseUpdate }
    );
  }

  await notificationService.notifySafe(patient?.userId, {
    tokenId: token.tokenId,
    ...copy,
  });

  return {
    token,
    queue,
  };
};

module.exports = {
  book,
  list,
  getById,
  myQueue,
  updateStatus,
  httpError,
};
