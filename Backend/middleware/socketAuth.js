
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');

    if (!user || !user.isActive) {
      return next(new Error('Account not found or inactive'));
    }

    if (user.role !== 'doctor') {
      return next(new Error('Only doctors can connect to this service'));
    }

    const doctor = await Doctor.findOne({ user: user._id }).select('_id');

    if (!doctor) {
      return next(new Error('Doctor profile not found'));
    }

    socket.user = user;
    socket.data.doctorId = String(doctor._id);

    next();
  } catch (error) {
    next(new Error('Socket authentication failed'));
  }
};

module.exports = socketAuth;
