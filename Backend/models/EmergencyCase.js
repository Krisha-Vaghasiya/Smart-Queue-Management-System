
const mongoose = require("mongoose");

const emergencyCaseSchema = new mongoose.Schema(
  {
    // Case and patient information
    caseNumber: {
      type: String,
      required: true,
      unique: true,
    },

    // Numeric sequence used for generating unique emergency case numbers.
    sequence: {
      type: Number,
      default: 0,
    },

    // Identifies the internal counter record.
    isCounter: {
      type: Boolean,
      default: false,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
    },

    patientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
       required: function () {
        return !this.isCounter;
      },
      trim: true,
    },

    patientName: {
      type: String,
      required: true,
      trim: true,
    },

    patientAge: {
      type: Number,
      min: 0,
      max: 120,
    },

    patientPhone: {
      type: String,
      trim: true,
    },

    bloodGroup: {
      type: String,
    },

    // Department and doctor
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: function () {
        return !this.isCounter;
      },
    },

    assignedDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
    },

    assignedDoctorName: {
      type: String,
      default: "",
    },

    emergencyReason: {
      type: String,
      required: function () {
        return !this.isCounter;
      },
    },

    reportedBy: {
      type: String,
      default: "",
    },

    // Emergency case status
    status: {
      type: String,
      enum: [
        "awaiting_assessment",
        "under_assessment",
        "under_treatment",
        "completed",
        "transferred",
        "cancelled",
      ],
      default: "awaiting_assessment",
      index: true,
    },

    // Clinical assessment
    clinicalPriority: {
      type: String,
      enum: ["unassigned", "critical", "high", "moderate"],
      default: "unassigned",
    },

    clinicalNotes: {
      type: String,
      default: "",
    },

    assessedBy: {
      type: String,
      default: "",
    },

    assessedAt: Date,

    // Linked emergency token and queue
    tokenId: {
      type: String,
      default: "",
    },

    queuePosition: {
      type: Number,
      default: 0,
    },

    estimatedWaitingTime: {
      type: Number,
      default: 0,
    },

    // Transfer and closure information
    transferredFromDepartment: String,
    transferredToDepartment: String,
    transferredAt: Date,
    closedAt: Date,
  },
  {
    timestamps: true,
  }
);

emergencyCaseSchema.index({
  status: 1,
  clinicalPriority: 1,
});

module.exports =
  mongoose.models.EmergencyCase ||
  mongoose.model("EmergencyCase", emergencyCaseSchema);
