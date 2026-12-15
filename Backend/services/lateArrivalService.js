
const Token = require('../models/Token');
const Doctor = require('../models/Doctor');
const queueService = require('./queueService');
const notificationService = require('./notificationService');
const Patient = require('../models/Patient');
const {
  GRACE_MINUTES,
  classifyArrival,
} = require('../utils/calculateLateArrival');

const HOSPITAL_TIMEZONE = 'Asia/Kolkata';

const hospitalDate = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: HOSPITAL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

const scheduledStartOf = (token) => {
  if (!token.arrivalDeadline) {
    const error = new Error(
      'Arrival deadline is not available for this token. Please recalculate the queue first.'
    );
    error.status = 409;
    throw error;
  }

  return new Date(
    new Date(token.arrivalDeadline).getTime() -
      GRACE_MINUTES * 60 * 1000
  );
};

const checkIn = async (token, arrivalAt, actor) => {
  if (token.status !== 'waiting') {
    const error = new Error(`Cannot check in a ${token.status} token`);
    error.status = 409;
    throw error;
  }

  // Walk-in patients are already marked as arrived.
  if (token.isWalkIn || token.arrivalAt) {
    const error = new Error('Patient arrival has already been recorded');
    error.status = 409;
    throw error;
  }

  const arrival = arrivalAt ? new Date(arrivalAt) : new Date();

  if (Number.isNaN(arrival.getTime())) {
    const error = new Error('Invalid arrival date');
    error.status = 400;
    throw error;
  }

  // Allow check-in only on the appointment date.
  const appointmentDate = hospitalDate(
    new Date(token.appointmentDate)
  );

  const arrivalDate = hospitalDate(arrival);

  if (arrivalDate !== appointmentDate) {
    const error = new Error(
      `Check-in is allowed only on the appointment date (${appointmentDate}).`
    );
    error.status = 409;
    throw error;
  }

  const result = classifyArrival(scheduledStartOf(token), arrival);

  // Capture the queue estimate before marking this patient as arrived.
  const queue = await queueService.recalculate(
    token.doctorId,
    token.appointmentDate
  );

  const prediction = queue.find(
    (entry) => String(entry.id) === String(token._id)
  );

  token.predictedWaitingTime = prediction
    ? prediction.estimatedWaitingTime
    : token.estimatedWaitingTime;

  token.predictionRecordedAt = new Date();

  token.arrivalAt = arrival;
  token.delayMinutes = result.delayMinutes;
  token.arrivalStatus = result.arrivalStatus;
  token.priorityPreserved = result.priorityPreserved;
  token.lateArrivalPriority = false;
  token.checkedInBy = actor?.name || actor?.email || 'Reception';

  if (result.isLate) {
    // Missed turn: leave the live queue until reception re-joins the patient.
    token.status = 'missed';
    token.missedAt = new Date();
    token.queuePosition = 0;
    token.estimatedWaitingTime = 0;
  }

  await token.save();

  await queueService.recalculate(
    token.doctorId,
    token.appointmentDate
  );

  const patient = await Patient.findById(token.patientId).select('userId');

  await notificationService.notifySafe(patient?.userId, {
    tokenId: token.tokenId,
    title: result.isMissed ? 'Missed turn' : 'Arrival confirmed',
    message: result.isMissed
      ? `You arrived ${result.delayMinutes} min late (grace period ${GRACE_MINUTES} min). Token ${token.tokenId} was marked as a missed turn — please rejoin the queue at the reception desk.`
      : `Arrival recorded for token ${token.tokenId}. Your place in the queue is kept.`,
    type: 'queue_update',
  });

  return { token, ...result };
};

const rejoin = async (token, actor) => {
  if (token.arrivalStatus !== 'missed_turn' && token.status !== 'missed') {
    const error = new Error('Only a missed token can rejoin the queue');
    error.status = 409;
    throw error;
  }

  token.status = 'waiting';
  token.arrivalStatus = 'rejoined';
  token.priorityPreserved = false;
  token.lateArrivalPriority = false;
  token.rejoinedAt = new Date();
  token.arrivalAt = new Date();
  token.checkedInBy = actor?.name || token.checkedInBy;

  await token.save();

  const doctor = await Doctor.findById(token.doctorId);

  const queue = await queueService.recalculate(
    token.doctorId,
    token.appointmentDate
  );

  const mine = queue.find(
    (entry) => String(entry.id) === String(token._id)
  );

  if (mine) {
    token.queuePosition = mine.queuePosition;
    token.estimatedWaitingTime = mine.estimatedWaitingTime;
    await token.save();
  }

  const patient = await Patient.findById(token.patientId).select('userId');

  await notificationService.notifySafe(patient?.userId, {
    tokenId: token.tokenId,
    title: 'Rejoined the queue',
    message: `Token ${token.tokenId} was added to the end of the queue for ${doctor?.name || 'your doctor'}. Position ${token.queuePosition}, estimated wait ${token.estimatedWaitingTime} min.`,
    type: 'queue_update',
  });

  return {
    token,
    queuePosition: token.queuePosition,
    estimatedWaitingTime: token.estimatedWaitingTime,
  };
};

module.exports = {
  checkIn,
  rejoin,
  scheduledStartOf,
  GRACE_MINUTES,
};
