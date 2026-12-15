
const Token = require('../models/Token');
const Doctor = require('../models/Doctor');
const {
  ACTIVE_STATUSES,
  dayRange,
  sortQueue,
  buildQueue,
} = require('../utils/calculateWaitingTime');

const DEFAULT_AVG_MINUTES = 15;
const EWMA_ALPHA = 0.2;
const HISTORY_DAYS = 30;
const MAX_CONSULTATION_MINUTES = 180;

// Calculate the median of an array.
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 !== 0) {
    return sorted[middle];
  }

  return (sorted[middle - 1] + sorted[middle]) / 2;
};

// Calculate the doctor's adaptive consultation average.
const averageFor = async (doctor) => {
  const baseline =
    Number(doctor?.avgConsultationMinutes) > 0
      ? Number(doctor.avgConsultationMinutes)
      : DEFAULT_AVG_MINUTES;

  if (!doctor?._id) return baseline;

  const historyStart = new Date();
  historyStart.setDate(historyStart.getDate() - HISTORY_DAYS);

  const completed = await Token.find({
    doctorId: doctor._id,
    status: 'completed',
    completedAt: { $gte: historyStart },
    consultationDuration: {
      $gt: 0,
      $lte: MAX_CONSULTATION_MINUTES,
    },
  })
    .sort({ completedAt: 1 })
    .select('consultationDuration');

  if (!completed.length) return baseline;

  let estimate = baseline;
  const acceptedHistory = [];
  let unusualValues = [];

  for (const token of completed) {
    const actual = Number(token.consultationDuration);

    // Wait for enough history before detecting unusual durations.
    if (acceptedHistory.length < 5) {
      estimate =
        EWMA_ALPHA * actual +
        (1 - EWMA_ALPHA) * estimate;

      acceptedHistory.push(actual);
      continue;
    }

    const historyMedian = median(acceptedHistory);
    const deviations = acceptedHistory.map(
      (value) => Math.abs(value - historyMedian)
    );

    const mad = median(deviations);

    // Use historical data, not the admin baseline, for outlier detection.
    const allowedDeviation = Math.max(5, 3 * 1.4826 * mad);

    const isUnusual =
      Math.abs(actual - historyMedian) > allowedDeviation;

    if (isUnusual) {
      unusualValues.push(actual);

      // Accept a repeated change after three consecutive unusual values.
      if (unusualValues.length < 3) {
        continue;
      }

      for (const value of unusualValues) {
        estimate =
          EWMA_ALPHA * value +
          (1 - EWMA_ALPHA) * estimate;

        acceptedHistory.push(value);
      }

      unusualValues = [];
    } else {
      unusualValues = [];

      estimate =
        EWMA_ALPHA * actual +
        (1 - EWMA_ALPHA) * estimate;

      acceptedHistory.push(actual);
    }

    // Keep only the latest seven accepted durations for outlier detection.
    if (acceptedHistory.length > 7) {
      acceptedHistory.shift();
    }
  }

  return Math.max(1, Number(estimate.toFixed(1)));
};



const showUpRateFor = async (doctor) => {
  if (!doctor?._id) return 1;

  // Get today's hospital-date boundaries.
  const todayRange = dayRange(new Date());
  const todayStart = todayRange.$gte;

  // Calculate the beginning of the previous 30 hospital days.
  const historyStart = new Date(
    todayStart.getTime() - HISTORY_DAYS * 24 * 60 * 60 * 1000
  );

  const history = await Token.find({
    doctorId: doctor._id,
    appointmentDate: {
      $gte: historyStart,
      $lt: todayStart,
    },
    status: { $ne: 'cancelled' },
    isWalkIn: { $ne: true },
    priority: { $ne: 'emergency' },
  }).select('arrivalAt');

  if (history.length === 0) return 1;

  const arrived = history.filter(
    (token) => token.arrivalAt
  ).length;

  return arrived / history.length;
};


// Estimated wait for a token at its 1-based queue position.
const estimate = (position, avgMinutes) =>
  Math.max(
    0,
    Math.round(
      (Number(position) - 1) *
        (avgMinutes || DEFAULT_AVG_MINUTES)
    )
  );

const queueFor = (tokens, avgMinutes, showUpRate = 1) =>
  buildQueue(tokens, avgMinutes, showUpRate);

const tokensForDay = (doctorId, appointmentDate) =>
  Token.find({
    doctorId,
    appointmentDate: dayRange(appointmentDate),
  });

const nextCallablePatient = (tokens) =>
  sortQueue(tokens).find(
    (token) =>
      token.status === 'waiting' && token.arrivalAt
  ) || null;

module.exports = {
  DEFAULT_AVG_MINUTES,
  ACTIVE_STATUSES,
  averageFor,
  showUpRateFor,
  estimate,
  queueFor,
  tokensForDay,
  nextCallablePatient,
  dayRange,
};
