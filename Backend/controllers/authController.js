const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');

const crypto = require('crypto');
const { sendPasswordResetEmail } = require('../services/emailService');


// POST /api/auth/google — Google login/signup
exports.googleLogin = async (req, res, next) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: 'Google credential is required',
      });
    }

    // Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        message: 'Google email is not verified',
      });
    }

    const email = payload.email.toLowerCase().trim();
    const googleId = payload.sub;
    const fullName = payload.name || email.split('@')[0];

    // Find existing Google account or account with same verified email
    let user = await User.findOne({
      $or: [{ googleId }, { email }],
    });

    if (user) {
      if (!user.isActive) {
        return res.status(403).json({
          message: 'Account is inactive',
        });
      }

      // Link the verified Google identity to an existing account
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      // Create a new patient account
      user = await User.create({
        email,
        googleId,
        provider: 'google',
        role: 'patient',
      });

      // Create corresponding patient profile
      await Patient.create({
        userId: user._id,
        fullName,
        email,
      });
    }

    return sendUser(res, user);
  } catch (error) {
    return next(error);
  }
};


const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const sendUser = (res, user, status = 200) =>
  res.status(status).json({
    _id: user._id,
    email: user.email,
    role: user.role,
    token: signToken(user._id),
  });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/signup  — patients self-register
exports.signup = async (req, res, next) => {
  try {
    const { password, fullName } = req.body;
    const email = typeof req.body.email === 'string' ? req.body.email.toLowerCase().trim() : '';
    if (!email || typeof password !== 'string' || !password || !fullName) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (await User.findOne({ email })) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({ email, password, role: 'patient' });
    await Patient.create({ userId: user._id, fullName, email });
    return sendUser(res, user, 201);
  } catch (error) {
    return next(error);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    // Google-only accounts have no password hash: treat as invalid credentials.
    if (!user || !user.password || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) return res.status(403).json({ message: 'Account is inactive' });
    return sendUser(res, user);
  } catch (error) {
    return next(error);
  }
};

// GET /api/auth/me
exports.me = async (req, res, next) => {
  try {
    const out = req.user.toObject();
    if (req.user.role === 'doctor') {
      const doc = await Doctor.findOne({ user: req.user._id }).select('name');
      out.name = doc?.name;
    } else if (req.user.role === 'patient') {
      const pat = await Patient.findOne({ userId: req.user._id }).select('fullName');
      out.fullName = pat?.fullName;
    }
    return res.json(out);
  } catch (error) {
    return next(error);
  }
};

// POST /api/auth/logout — JWT is stateless; the client discards the token.
exports.logout = async (req, res) => res.json({ message: 'Logged out' });



// POST /api/auth/users — Super Admin creates Doctor / Receptionist accounts
exports.createStaff = async (req, res, next) => {
  try {
    const {
      email,
      password,
      role,
      name,
      departmentId,
      specialization,
      qualification,
      avgConsultationMinutes,
    } = req.body;

    // Only Doctor and Receptionist accounts can be created
    if (!['doctor', 'receptionist'].includes(role)) {
      return res.status(400).json({
        message: 'Role must be doctor or receptionist',
      });
    }

    // Validate email and password
    const normalizedEmail =
      typeof email === 'string' ? email.toLowerCase().trim() : '';

    if (!normalizedEmail || typeof password !== 'string' || !password) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Enter a valid email address',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters',
      });
    }

    // Doctor-specific validation
    if (role === 'doctor' && (!name?.trim() || !departmentId)) {
      return res.status(400).json({
        message: 'Doctor name and department are required',
      });
    }

    // Check duplicate email
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({
        message: 'Email already registered',
      });
    }

    let department = null;

    // Validate department for Doctor
    if (role === 'doctor') {
      department = await Department.findById(departmentId);

      if (!department) {
        return res.status(400).json({
          message: 'Department not found',
        });
      }
    }

    // Create user account
    const user = await User.create({
      email: normalizedEmail,
      password,
      role,
    });

    let doctor = null;

    // Create Doctor profile only for Doctor accounts
    if (role === 'doctor') {
      doctor = await Doctor.create({
        user: user._id,
        name: name.trim(),
        email: user.email,
        departmentId: department._id,
        specialization: specialization || '',
        qualification: qualification || '',
        ...(Number(avgConsultationMinutes) >= 1
          ? { avgConsultationMinutes: Number(avgConsultationMinutes) }
          : {}),
      });
    }

    return res.status(201).json({
      _id: user._id,
      doctorId: doctor?._id || null,
      email: user.email,
      role: user.role,
      message: `${role === 'doctor' ? 'Doctor' : 'Receptionist'} account created successfully`,
    });
  } catch (error) {
    return next(error);
  }
};



// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: 'Email address is required',
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    });

    // Always return the same response to avoid revealing registered emails.
    const responseMessage =
      'If an account exists with that email, you will receive a password reset link shortly.';

    if (!user || !user.isActive) {
      return res.json({ message: responseMessage });
    }

    // Generate a secure random token.
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Store only the hashed token in MongoDB.
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Token expires after 15 minutes.
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
    try {
      await sendPasswordResetEmail(user.email, resetUrl);
    } catch (emailError) {
      // Remove the unused token if email delivery fails.
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      console.error('Password reset email failed:', emailError.message);
    }

    return res.json({ message: responseMessage });
  } catch (error) {
    return next(error);
  }
};


// POST /api/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        message: 'Reset token and new password are required',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters',
      });
    }

    // Hash the received token to compare with the stored hash.
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired password reset link',
      });
    }

    // Update password. User model middleware will hash it.
    user.password = password;

    // Make the reset token unusable after successful reset.
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return res.json({
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    return next(error);
  }
};
