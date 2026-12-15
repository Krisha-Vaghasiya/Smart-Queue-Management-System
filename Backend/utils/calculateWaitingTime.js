
const Token = require('../models/Token');
const Doctor = require('../models/Doctor');

const ACTIVE_STATUSES = ['waiting', 'in_progress'];
const HOSPITAL_TIME_ZONE = 'Asia/Kolkata';

// Get the hospital's date parts.
const getHospitalDateParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: HOSPITAL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const result = {};

  parts.forEach((part) => {
    if (part.type !== 'literal') {
      result[part.type] = Number(part.value);
    }
  });

  return result;
};

// Convert hospital calendar date to UTC boundaries.
const dayRange = (date) => {
  const parts = getHospitalDateParts(new Date(date));

  const start = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day) - 330 * 60000
  );

  const end = new Date(start.getTime() + 24 * 60 * 60000);

  return { $gte: start, $lt: end };
};

const sortQueue = (tokens) =>
  [...tokens].sort((a, b) => {
    const currentA = a.status === 'in_progress' ? 0 : 1;
    const currentB = b.status === 'in_progress' ? 0 : 1;

    if (currentA !== currentB) return currentA - currentB;

    const emergencyA = a.priority === 'emergency' ? 0 : 1;
    const emergencyB = b.priority === 'emergency' ? 0 : 1;

    if (emergencyA !== emergencyB) return emergencyA - emergencyB;

    const rankA = Number.isFinite(a.priorityRank) ? a.priorityRank : 9;
    const rankB = Number.isFinite(b.priorityRank) ? b.priorityRank : 9;

    if (rankA !== rankB) return rankA - rankB;

    return new Date(a.rejoinedAt || a.createdAt) -
      new Date(b.rejoinedAt || b.createdAt);
  });

const buildQueue = (tokens, avgMinutes, showUpRate = 1) => {
  const avg = Number(avgMinutes) > 0 ? Number(avgMinutes) : 15;

  const rate = Math.min(1, Math.max(0, Number(showUpRate)));

  const active = sortQueue(
    tokens.filter((token) => ACTIVE_STATUSES.includes(token.status))
  );

  const currentPatient = active.find(
    (token) => token.status === 'in_progress'
  );

  const waiting = active.filter(
    (token) => token.status === 'waiting'
  );

  let remainingCurrentMinutes = 0;

  if (currentPatient?.startedAt) {
    const elapsedMilliseconds =
      Date.now() - new Date(currentPatient.startedAt).getTime();

    const elapsedMinutes = Math.ceil(elapsedMilliseconds / 60000);

    const expectedRemainingMinutes = Math.ceil(avg - elapsedMinutes);

    remainingCurrentMinutes =
      expectedRemainingMinutes > 0
        ? expectedRemainingMinutes
        : 3;
  }

  let expectedTimeAhead = remainingCurrentMinutes;

  const waitingQueue = waiting.map((token, index) => {
    const estimatedWaitingTime = Math.round(expectedTimeAhead);

    const expectedConsultationTime = token.arrivalAt
      ? avg
      : avg * rate;

    expectedTimeAhead += expectedConsultationTime;

    return {
      id: token._id,
      queuePosition: index + 1,
      estimatedWaitingTime,
    };
  });

  return [
    ...active
      .filter((token) => token.status === 'in_progress')
      .map((token) => ({
        id: token._id,
        queuePosition: 0,
        estimatedWaitingTime: 0,
      })),
    ...waitingQueue,
  ];
};

const recalculateQueue = async (doctorId, appointmentDate, avgMinutes) => {
  const tokens = await Token.find({
    doctorId,
    appointmentDate: dayRange(appointmentDate),
  });

  const doctor = await Doctor.findById(doctorId);

  // Use the doctor's adaptive average if no average was supplied.
  let average = avgMinutes;

  if (!(Number(average) > 0)) {
    const waitingTimeService = require('../services/waitingTimeService');
    average = await waitingTimeService.averageFor(doctor);
  }

  const waitingTimeService = require('../services/waitingTimeService');

  const showUpRate = await waitingTimeService.showUpRateFor(doctor);

  const queue = buildQueue(tokens, average, showUpRate);

  await Promise.all(
    queue.map((item) =>
      Token.updateOne(
        { _id: item.id },
        {
          $set: {
            queuePosition: item.queuePosition,
            estimatedWaitingTime: item.estimatedWaitingTime,
          },
        }
      )
    )
  );

  return queue;
};

module.exports = {
  ACTIVE_STATUSES,
  dayRange,
  sortQueue,
  buildQueue,
  recalculateQueue,
};
