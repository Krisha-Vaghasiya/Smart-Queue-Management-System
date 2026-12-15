
const GRACE_MINUTES = Number(process.env.GRACE_MINUTES) || 30;

const minutesBetween = (from, to) => {
  const start = new Date(from);
  const end = new Date(to);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
};

const classifyArrival = (bookingTime, arrivalAt) => {
  const delayMinutes = minutesBetween(bookingTime, arrivalAt);
  const isLate = delayMinutes > GRACE_MINUTES;

  return {
    delayMinutes,
    graceMinutes: GRACE_MINUTES,
    arrivalStatus: isLate
      ? 'missed_turn'
      : delayMinutes === 0
        ? 'on_time'
        : 'late_preserved',
    priorityPreserved: !isLate,
    isLate,
    isMissed: isLate,
  };
};

module.exports = { GRACE_MINUTES, minutesBetween, classifyArrival };
