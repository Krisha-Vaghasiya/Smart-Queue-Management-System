
const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    age: {
      type: Number,
      min: 0,
      max: 120,
    },

    bloodGroup: {
      type: String,
      enum: [
        "A+",
        "A-",
        "B+",
        "B-",
        "O+",
        "O-",
        "AB+",
        "AB-",
        null,
      ],
    },

    phone: {
      type: String,
      trim: true,
    },

    address: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Allow multiple walk-in patients without user accounts.
patientSchema.index(
  { userId: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model("Patient", patientSchema);
