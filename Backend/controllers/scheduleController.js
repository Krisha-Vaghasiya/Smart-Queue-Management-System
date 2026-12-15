
const mongoose = require('mongoose');

const DoctorSchedule = require('../models/DoctorSchedule');
const Doctor = require('../models/Doctor');
const Token = require('../models/Token');
const EmergencyCase = require('../models/EmergencyCase');

const queueService = require('../services/queueService');
const notificationService = require('../services/notificationService');

const {
  ACTIVE_STATUSES,
  dayRange,
} = require('../utils/calculateWaitingTime');

const { ok, created } = require('../utils/sendResponse');

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const validTimes = (s, e) =>
  TIME_RE.test(s || '') &&
  TIME_RE.test(e || '') &&
  s < e;

const validLeaveDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

// Add calendar days without timezone shifting.
const addCalendarDays = (dateString, days) => {
  const [year, month, day] = dateString.split('-').map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + days)
  );

  return date.toISOString().slice(0, 10);
};

// Format a date for patient notifications.
const formatLeaveDate = (dateString) =>
  new Date(`${dateString}T00:00:00.000Z`).toLocaleDateString(
    'en-IN',
    {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );

// Find the next working date and working hours for a doctor.
const getNextAvailableDate = async (doctorId, leaveDate) => {
  const schedules = await DoctorSchedule.find({
    doctorId,
    scheduleType: 'regular',
    isActive: true,
  }).select('dayOfWeek startTime endTime');

  if (!schedules.length) {
    return null;
  }

  const weeklySchedules = new Map(
    schedules.map((schedule) => [
      schedule.dayOfWeek,
      schedule,
    ])
  );

  // Approved future leave dates must also be skipped.
  const futureLeaves = await DoctorSchedule.find({
    doctorId,
    scheduleType: 'leave',
    leaveDate: { $gt: leaveDate },
    isActive: true,
    $or: [
      { approvalStatus: 'approved' },
      { approvalStatus: { $exists: false } },
    ],
  }).select('leaveDate');

  const leaveDates = new Set(
    futureLeaves.map((leave) => leave.leaveDate)
  );

  // Search the next 365 calendar days.
  for (let offset = 1; offset <= 365; offset += 1) {
    const candidate = addCalendarDays(leaveDate, offset);

    const dayOfWeek = new Date(
      `${candidate}T00:00:00.000Z`
    ).getUTCDay();

    // Hospital is closed every Sunday.
    if (dayOfWeek === 0) continue;

    const schedule = weeklySchedules.get(dayOfWeek);

    if (!schedule) continue;

    if (leaveDates.has(candidate)) continue;

    return {
      date: candidate,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
    };
  }

  return null;
};

// GET /api/schedules
// View regular doctor schedules.
exports.getSchedules = async (req, res, next) => {
  try {
    const query = {
      scheduleType: 'regular',
    };

    if (req.query.doctorId) {
      query.doctorId = req.query.doctorId;
    }

    const schedules = await DoctorSchedule.find(query)
      .populate('doctorId', 'name')
      .sort({ dayOfWeek: 1 });

    return ok(res, schedules);
  } catch (error) {
    return next(error);
  }
};

// POST /api/schedules
// Create regular doctor schedule.
exports.createSchedule = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.body.doctorId);

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor not found',
      });
    }

    if (
      req.body.dayOfWeek === undefined ||
      req.body.dayOfWeek === null
    ) {
      return res.status(400).json({
        message: 'dayOfWeek is required',
      });
    }

    const {
      dayOfWeek,
      startTime,
      endTime,
      slotMinutes,
      isActive,
    } = req.body;

    if (!validTimes(startTime, endTime)) {
      return res.status(400).json({
        message:
          'startTime/endTime must be HH:MM and start must be before end',
      });
    }

    const schedule = await DoctorSchedule.create({
      doctorId: doctor._id,
      departmentId: doctor.departmentId,
      scheduleType: 'regular',
      dayOfWeek,
      startTime,
      endTime,
      slotMinutes,
      isActive,
    });

    return created(res, schedule);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/schedules/:id
// Update regular doctor schedule.
exports.updateSchedule = async (req, res, next) => {
  try {
    const {
      startTime,
      endTime,
      slotMinutes,
      isActive,
      dayOfWeek,
    } = req.body;

    const existingSchedule = await DoctorSchedule.findOne({
      _id: req.params.id,
      scheduleType: 'regular',
    });

    if (!existingSchedule) {
      return res.status(404).json({
        message: 'Regular schedule not found',
      });
    }

    const doctor = await Doctor.findById(existingSchedule.doctorId);

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor not found',
      });
    }

    const changes = Object.fromEntries(
      Object.entries({
        startTime,
        endTime,
        slotMinutes,
        isActive,
        dayOfWeek,
      }).filter(([, value]) => value !== undefined)
    );

    const finalStartTime =
      changes.startTime ?? existingSchedule.startTime;

    const finalEndTime =
      changes.endTime ?? existingSchedule.endTime;

    if (!validTimes(finalStartTime, finalEndTime)) {
      return res.status(400).json({
        message:
          'startTime/endTime must be HH:MM and start must be before end',
      });
    }

    changes.departmentId = doctor.departmentId;

    const schedule = await DoctorSchedule.findByIdAndUpdate(
      req.params.id,
      changes,
      {
        new: true,
        runValidators: true,
      }
    );

    return ok(res, schedule);
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/schedules/:id
// Delete regular doctor schedule.
exports.deleteSchedule = async (req, res, next) => {
  try {
    const schedule = await DoctorSchedule.findOneAndDelete({
      _id: req.params.id,
      scheduleType: 'regular',
    });

    if (!schedule) {
      return res.status(404).json({
        message: 'Regular schedule not found',
      });
    }

    return ok(res, {
      message: 'Schedule removed',
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/schedules/leave
// Doctor views their own leave requests.
exports.getDoctorLeaves = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor profile not found',
      });
    }

    const leaves = await DoctorSchedule.find({
      doctorId: doctor._id,
      scheduleType: 'leave',
    })
      .populate('reviewedBy', 'email')
      .sort({ leaveDate: 1 });

    return ok(res, leaves);
  } catch (error) {
    return next(error);
  }
};

// POST /api/schedules/leave
// Doctor submits a new pending leave request.
exports.createDoctorLeave = async (req, res, next) => {
  try {
    const {
      leaveDate,
      reason,
      leaveDuration = 'full_day',
    } = req.body;

    if (!validLeaveDate(leaveDate)) {
      return res.status(400).json({
        message:
          'Please provide a valid leave date in YYYY-MM-DD format',
      });
    }

    if (!['full_day', 'half_day'].includes(leaveDuration)) {
      return res.status(400).json({
        message: 'Leave duration must be full_day or half_day',
      });
    }

    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor profile not found',
      });
    }

    const leave = await DoctorSchedule.create({
      doctorId: doctor._id,
      departmentId: doctor.departmentId,
      scheduleType: 'leave',
      leaveDate,
      leaveDuration,
      reason: reason || '',

      // Pending leave does not block bookings.
      isActive: false,
      approvalStatus: 'pending',
    });

    return created(res, {
      message: 'Leave request submitted for Super Admin approval',
      leave,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Leave has already been submitted for this date',
      });
    }

    return next(error);
  }
};

// DELETE /api/schedules/leave/:id
// Doctor can withdraw only pending leave requests.
exports.deleteDoctorLeave = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor profile not found',
      });
    }

    const leave = await DoctorSchedule.findOne({
      _id: req.params.id,
      doctorId: doctor._id,
      scheduleType: 'leave',
    });

    if (!leave) {
      return res.status(404).json({
        message: 'Leave request not found',
      });
    }

    if (leave.approvalStatus !== 'pending') {
      return res.status(409).json({
        message: 'Only pending leave requests can be withdrawn',
      });
    }

    await DoctorSchedule.findByIdAndDelete(leave._id);

    return ok(res, {
      message: 'Leave request withdrawn successfully',
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/schedules/leave/requests
// Super Admin views all doctor leave requests.
exports.getLeaveRequests = async (req, res, next) => {
  try {
    const query = {
      scheduleType: 'leave',
    };

    if (req.query.status) {
      if (
        !['pending', 'approved', 'rejected'].includes(
          req.query.status
        )
      ) {
        return res.status(400).json({
          message: 'Invalid leave approval status',
        });
      }

      query.approvalStatus = req.query.status;
    }

    const leaves = await DoctorSchedule.find(query)
      .populate({
        path: 'doctorId',
        select: 'name specialization',
      })
      .populate('departmentId', 'name')
      .populate('reviewedBy', 'email')
      .sort({ createdAt: -1 });

    return ok(res, leaves);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/schedules/leave/:id/review
// Super Admin approves or rejects a leave request.
exports.reviewDoctorLeave = async (req, res, next) => {
  try {
    const { approvalStatus, reviewNote = '' } = req.body;

    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({
        message: 'Status must be approved or rejected',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid leave request ID',
      });
    }

    const existingLeave = await DoctorSchedule.findOne({
      _id: req.params.id,
      scheduleType: 'leave',
    });

    if (!existingLeave) {
      return res.status(404).json({
        message: 'Leave request not found',
      });
    }

    if (existingLeave.approvalStatus !== 'pending') {
      return res.status(409).json({
        message: 'This leave request has already been reviewed',
      });
    }

    const doctor = await Doctor.findById(existingLeave.doctorId)
      .populate('departmentId', 'name');

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor not found',
      });
    }

    const now = new Date();

    // Atomically update only a pending request.
    const leave = await DoctorSchedule.findOneAndUpdate(
      {
        _id: existingLeave._id,
        approvalStatus: 'pending',
      },
      {
        $set: {
          approvalStatus,
          isActive: approvalStatus === 'approved',
          reviewedBy: req.user._id,
          reviewedAt: now,
          reviewNote: String(reviewNote).trim(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!leave) {
      return res.status(409).json({
        message: 'This leave request has already been reviewed',
      });
    }

    // Rejection does not cancel tokens or affect bookings.
    if (approvalStatus === 'rejected') {
      return ok(res, {
        message: 'Leave request rejected successfully',
        leave,
        affectedTokens: 0,
        notifiedPatients: 0,
      });
    }

    // Find the next working date for patient notifications.
    const nextAvailable = await getNextAvailableDate(
      doctor._id,
      leave.leaveDate
    );

    // Find all active tokens for this doctor on this leave date.
    const affectedTokens = await Token.find({
      doctorId: doctor._id,
      appointmentDate: dayRange(leave.leaveDate),
      status: { $in: ACTIVE_STATUSES },
    }).populate('patientId', 'fullName userId');

    const tokenIds = affectedTokens.map((token) => token.tokenId);

    // Cancel waiting and in-progress tokens.
    if (affectedTokens.length > 0) {
      const affectedIds = affectedTokens.map(
        (token) => token._id
      );

      await Token.updateMany(
        {
          _id: { $in: affectedIds },
          status: { $in: ACTIVE_STATUSES },
        },
        {
          $set: {
            status: 'cancelled',
            cancelledAt: now,
            queuePosition: 0,
            estimatedWaitingTime: 0,
          },
        }
      );

      // Keep linked emergency cases synchronized.
      await EmergencyCase.updateMany(
        {
          tokenId: { $in: tokenIds },
        },
        {
          $set: {
            status: 'cancelled',
            closedAt: now,
          },
        }
      );
    }

    // Recalculate the queue after cancellation.
    await queueService.recalculate(
      doctor._id,
      leave.leaveDate
    );

    // Group tokens by patient account.
    // Each patient receives only one notification.
    const patients = new Map();

    for (const token of affectedTokens) {
      const userId = token.patientId?.userId;

      if (!userId) continue;

      const key = String(userId);

      if (!patients.has(key)) {
        patients.set(key, {
          userId,
          tokenIds: [],
        });
      }

      patients.get(key).tokenIds.push(token.tokenId);
    }

    // Send dashboard notification and Brevo email.
    const notificationTasks = [];

    for (const patient of patients.values()) {
      const tokenList = patient.tokenIds.join(', ');

      let availabilityMessage;

      if (nextAvailable) {
        availabilityMessage =
          `The next available working date is ${formatLeaveDate(
            nextAvailable.date
          )}, from ${nextAvailable.startTime} to ${nextAvailable.endTime}.`;
      } else {
        availabilityMessage =
          'Please contact the hospital receptionist to confirm the next available working date and time.';
      }

      const message =
        `Dr. ${doctor.name}'s leave request for ${formatLeaveDate(
          leave.leaveDate
        )} has been approved. Your token(s) ${tokenList} have been cancelled. ` +
        `${availabilityMessage} Please contact the hospital receptionist to arrange a replacement token.`;

      notificationTasks.push(
        notificationService.notifySafe(patient.userId, {
          tokenId: patient.tokenIds[0],
          title: 'Doctor leave approved - token cancelled',
          message,
          type: 'doctor_availability',
        })
      );
    }

    await Promise.all(notificationTasks);

    return ok(res, {
      message: 'Leave request approved successfully',
      leave,
      affectedTokens: affectedTokens.length,
      notifiedPatients: patients.size,
      nextAvailable,
    });
  } catch (error) {
    return next(error);
  }
};
