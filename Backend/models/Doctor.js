
const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    specialization: { type: String, default: '' },
    qualification: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true },
    avgConsultationMinutes: { type: Number, default: 15, min: 1 },
  },
  { timestamps: true }
);

doctorSchema.index({ departmentId: 1, isAvailable: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);