
const Token = require('../models/Token');
const Doctor = require('../models/Doctor');
const waitingTimeService = require('./waitingTimeService');
const notificationService = require('./notificationService');
const { dayRange } = require('../utils/calculateWaitingTime');
const DoctorSchedule = require('../models/DoctorSchedule');

const { GRACE_MINUTES } = require('../utils/calculateLateArrival');

const HOSPITAL_TIME_ZONE = 'Asia/Kolkata';

const getHospitalDate = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: HOSPITAL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const calculateArrivalDeadline = (
  appointmentDate,
  startTime,
  estimatedWaitingTime
) => {
  // appointmentDate is stored as a date-only UTC value.
  const dateString = new Date(appointmentDate)
    .toISOString()
    .slice(0, 10);

  // Convert the doctor's scheduled start time to IST.
  const scheduledStart = new Date(
    `${dateString}T${startTime}:00+05:30`
  );

  if (Number.isNaN(scheduledStart.getTime())) {
    return null;
  }

  const today = getHospitalDate();
  const now = new Date();

  // For today's queue, calculate from the current time.
  // For future dates, calculate from the doctor's start time.
  const expectedTurn = new Date(
    dateString === today
      ? Math.max(scheduledStart.getTime(), now.getTime())
      : scheduledStart.getTime()
  );

  expectedTurn.setTime(
    expectedTurn.getTime() +
      Number(estimatedWaitingTime || 0) * 60 * 1000
  );

  // Add the late-arrival grace period.
  return new Date(
    expectedTurn.getTime() + GRACE_MINUTES * 60 * 1000
  );
};

/**
 * Recalculate and persist queue positions and estimated waiting times.
 * Send notifications when an emergency increases existing patients' waits.
 */
const recalculate = async (doctorId, appointmentDate, options = {}) => {
  const doctor = await Doctor.findById(doctorId)
    .populate('departmentId', 'name');

  const avg = await waitingTimeService.averageFor(doctor);
  const showUpRate = await waitingTimeService.showUpRateFor(doctor);

  const tokens = await waitingTimeService.tokensForDay(
    doctorId,
    appointmentDate
  );

  // Keep previous waiting times before updating them.
  const previousWaits = new Map(
    tokens.map((token) => [
      String(token._id),
      Number(token.estimatedWaitingTime || 0),
    ])
  );

  // Populate patient account information for notifications.
  await Token.populate(tokens, {
    path: 'patientId',
    select: 'userId fullName',
  });

  const queue = waitingTimeService.queueFor(
    tokens,
    avg,
    showUpRate
  );

  // Reset positions for inactive tokens.
  await Token.updateMany(
    {
      doctorId,
      appointmentDate: dayRange(appointmentDate),
      status: { $nin: ['waiting', 'in_progress'] },
    },
    {
      $set: {
        queuePosition: 0,
        estimatedWaitingTime: 0,
      },
    }
  );

  // Find the doctor's active schedule for this appointment day.
  const dayOfWeek = new Date(appointmentDate).getUTCDay();

 const schedule = await DoctorSchedule.findOne({
  doctorId,
  scheduleType: 'regular',
  dayOfWeek,
  isActive: true,
});

  // Save queue positions, waiting times, and arrival deadlines.
  await Promise.all(
    queue.map((entry) => {
      const token = tokens.find(
        (item) => String(item._id) === String(entry.id)
      );

      const update = {
        $set: {
          queuePosition: entry.queuePosition,
          estimatedWaitingTime: entry.estimatedWaitingTime,
        },
      };

      // Only regular waiting patients who have not checked in
      // need an arrival deadline.
      if (
        schedule &&
        token &&
        token.status === 'waiting' &&
        !token.isWalkIn &&
        !token.arrivalAt &&
        token.priority !== 'emergency'
      ) {
        const previousWait =
          previousWaits.get(String(entry.id)) || 0;

        const currentWait = Number(
          entry.estimatedWaitingTime || 0
        );

        let newDeadline;

        if (token.arrivalDeadline) {
          // An existing deadline must never move earlier.
          // Extend it only when the estimated wait increases.
          const waitIncrease = Math.max(
            0,
            currentWait - previousWait
          );

          newDeadline = new Date(
            new Date(token.arrivalDeadline).getTime() +
              waitIncrease * 60 * 1000
          );
        } else {
          // First deadline calculation.
          newDeadline = calculateArrivalDeadline(
            appointmentDate,
            schedule.startTime,
            currentWait
          );
        }

        if (newDeadline) {
          update.$max = {
            arrivalDeadline: newDeadline,
          };
        }
      }

      return Token.updateOne(
        { _id: entry.id },
        update
      );
    })
  );

  // Notify existing waiting patients only when an emergency increases their wait.
  if (options.reason === 'emergency') {
    const tokenMap = new Map(
      tokens.map((token) => [String(token._id), token])
    );

    const notifications = queue
      .filter((entry) => {
        const token = tokenMap.get(String(entry.id));

        if (!token || token.status !== 'waiting') return false;

        // Do not notify the emergency patient about their own emergency token.
        if (token.tokenId === options.triggeringTokenId) return false;

        const previousWait =
          previousWaits.get(String(entry.id)) || 0;

        return entry.estimatedWaitingTime > previousWait;
      })
      .map((entry) => {
        const token = tokenMap.get(String(entry.id));
        const previousWait =
          previousWaits.get(String(entry.id)) || 0;

        const patient = token.patientId;

        if (!patient?.userId) return null;

        return notificationService.notifySafe(patient.userId, {
          tokenId: token.tokenId,
          title: 'Queue delayed due to emergency',
          message: `An emergency case has been added to the queue. Your estimated waiting time has increased from ${previousWait} to ${entry.estimatedWaitingTime} minutes.`,
          type: 'emergency',
        });
      })
      .filter(Boolean);

    await Promise.all(notifications);
  }

  return queue;
};

// Calculate an individual token's queue position and waiting time.
const positionOf = async (token) => {
  const tokens = await waitingTimeService.tokensForDay(
    token.doctorId,
    token.appointmentDate
  );

  const doctor = await Doctor.findById(token.doctorId);

  const avg = await waitingTimeService.averageFor(doctor);
  const showUpRate = await waitingTimeService.showUpRateFor(doctor);

  const queue = waitingTimeService.queueFor(
    tokens,
    avg,
    showUpRate
  );

  return (
    queue.find(
      (entry) => String(entry.id) === String(token._id)
    ) || {
      queuePosition: 0,
      estimatedWaitingTime: 0,
    }
  );
};

// Get the doctor's dashboard information.
const doctorSnapshot = async (doctorId) => {
  const doctor = await Doctor.findById(doctorId)
    .populate('departmentId', 'name');

  if (!doctor) {
    return {
      doctor: null,
      tokens: [],
      nextToken: null,
    };
  }

  const tokens = await Token.find({
    doctorId: doctor._id,
  })
    .populate('patientId', 'fullName phone bloodGroup age')
    .sort({ createdAt: -1 });

  const avg = await waitingTimeService.averageFor(doctor);
  const showUpRate = await waitingTimeService.showUpRateFor(doctor);

  const todayRange = dayRange(new Date());

  const todayTokens = tokens.filter(
    (token) =>
      token.appointmentDate >= todayRange.$gte &&
      token.appointmentDate < todayRange.$lt
  );

  return {
    doctor,
    tokens,
    nextToken: waitingTimeService.nextCallablePatient(todayTokens),
    avgConsultationMinutes: avg,
    showUpRate,
  };
};

// Count active patients by department.
const departmentCounts = async (appointmentDate) => {
  const tokens = await Token.find({
    appointmentDate: dayRange(appointmentDate),
    status: {
      $in: ['waiting', 'in_progress'],
    },
  }).populate('departmentId', 'name');

  const counts = new Map();

  tokens.forEach((token) => {
    const name = token.departmentId?.name || 'Unassigned';

    counts.set(
      name,
      (counts.get(name) || 0) + 1
    );
  });

  return [...counts.entries()].map(
    ([department, patients]) => ({
      department,
      patients,
    })
  );
};

module.exports = {
  recalculate,
  positionOf,
  doctorSnapshot,
  departmentCounts,
};
