
const mongoose = require('mongoose');

const doctorScheduleSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },

    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },

    // regular = weekly working schedule, leave = specific leave date
    scheduleType: {
      type: String,
      enum: ['regular', 'leave'],
      default: 'regular',
      required: true,
    },

    // 0 = Sunday ... 6 = Saturday
    dayOfWeek: {
      type: Number,
      min: 0,
      max: 6,
      required: function () {
        return this.scheduleType === 'regular';
      },
    },

    // Specific leave date in YYYY-MM-DD format
    leaveDate: {
      type: String,
      match: /^\d{4}-\d{2}-\d{2}$/,
      required: function () {
        return this.scheduleType === 'leave';
      },
    },

    // Regular working hours
    startTime: {
      type: String,
      required: function () {
        return this.scheduleType === 'regular';
      },
    },

    endTime: {
      type: String,
      required: function () {
        return this.scheduleType === 'regular';
      },
    },

    slotMinutes: {
      type: Number,
      default: 15,
      min: 5,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    reason: {
      type: String,
      trim: true,
      default: '',
    },

    // Leave duration
    leaveDuration: {
      type: String,
      enum: ['full_day', 'half_day'],
      default: function () {
        return this.scheduleType === 'leave'
          ? 'full_day'
          : undefined;
      },
      required: function () {
        return this.scheduleType === 'leave';
      },
    },

    // Leave approval workflow
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],

      // Preserve the behavior of old active leave records.
      // New leave requests will explicitly set pending.
      default: function () {
        if (this.scheduleType !== 'leave') return undefined;

        return this.isActive === false
          ? 'pending'
          : 'approved';
      },

      required: function () {
        return this.scheduleType === 'leave';
      },
    },

    // Super Admin who reviewed the request
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewNote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

// One regular schedule per doctor per weekday.
doctorScheduleSchema.index(
  { doctorId: 1, dayOfWeek: 1 },
  {
    unique: true,
    partialFilterExpression: {
      scheduleType: 'regular',
    },
  }
);

// One leave request per doctor per date.
doctorScheduleSchema.index(
  { doctorId: 1, leaveDate: 1 },
  {
    unique: true,
    partialFilterExpression: {
      scheduleType: 'leave',
    },
  }
);

module.exports =
  mongoose.models.DoctorSchedule ||
  mongoose.model('DoctorSchedule', doctorScheduleSchema);
