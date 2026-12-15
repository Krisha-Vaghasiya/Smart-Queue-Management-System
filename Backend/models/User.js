
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    auth0Id: { type: String, unique: true, sparse: true },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    googleId: { type: String, unique: true, sparse: true },

    password: { type: String, minlength: 6, select: false },

    provider: { type: String, default: 'local' },

    role: {
      type: String,
      enum: [
        'patient',
        'doctor',
        'superadmin',
        'receptionist',
        'admin', // Temporary legacy role
      ],
      default: 'patient',
    },

    isActive: { type: Boolean, default: true },

    // Password reset fields
    resetPasswordToken: {
      type: String,
      default: undefined,
      select: false,
    },

    resetPasswordExpires: {
      type: Date,
      default: undefined,
      select: false,
    },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);

  next();
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('User', userSchema);
