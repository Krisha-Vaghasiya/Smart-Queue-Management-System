
const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema(
  {
    tokenId: { type: String, required: true, unique: true },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },

    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },

    appointmentDate: {
      type: Date,
      required: true,
    },

    symptoms: {
      type: String,
      default: '',
    },

    status: {
      type: String,
      enum: ['waiting', 'in_progress', 'completed', 'cancelled', 'missed'],
      default: 'waiting',
      index: true,
    },

    queuePosition: { type: Number, default: 0 },
    estimatedWaitingTime: { type: Number, default: 0 },

    // Waiting-time prediction accuracy tracking
    predictedWaitingTime: { type: Number, default: null },
    actualWaitingTime: { type: Number, default: null },
    waitingTimeError: { type: Number, default: null },
    predictionRecordedAt: { type: Date, default: null },

    // Emergency priority
    priority: {
      type: String,
      enum: ['normal', 'emergency'],
      default: 'normal',
      index: true,
    },

    clinicalPriority: {
      type: String,
      enum: ['critical', 'high', 'moderate', null],
      default: null,
    },

    priorityRank: { type: Number, default: null },

    emergencyCaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyCase',
    },

    isWalkIn: { type: Boolean, default: false },

    // Late-arrival policy
    arrivalAt: Date,
    arrivalDeadline: Date,
    delayMinutes: { type: Number, default: null },

    arrivalStatus: {
      type: String,
      enum: ['on_time', 'late_preserved', 'missed_turn', 'rejoined', null],
      default: null,
    },

    priorityPreserved: { type: Boolean, default: null },
    lateArrivalPriority: { type: Boolean, default: false },
    checkedInBy: { type: String, default: '' },
    missedAt: Date,
    rejoinedAt: Date,

    startedAt: Date,
    completedAt: Date,
    cancelledAt: Date,

    consultationDuration: { type: Number, default: 0 },
  },
  { timestamps: true }
);

tokenSchema.index(
  { doctorId: 1, appointmentDate: 1, status: 1 }
);

tokenSchema.index(
  { patientId: 1 },
  {
    unique: true,
    name: 'one_active_normal_token_per_patient',
    partialFilterExpression: {
      status: { $in: ['waiting', 'in_progress'] },
      priority: 'normal',
    },
  }
);

module.exports =
  mongoose.models.Token || mongoose.model('Token', tokenSchema);
