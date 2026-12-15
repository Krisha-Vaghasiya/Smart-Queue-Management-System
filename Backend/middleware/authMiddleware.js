
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT and authenticate user
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Not authorised, no token',
      });
    }

    const decoded = jwt.verify(
      header.split(' ')[1],
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.id).select('-password');

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: 'Account not found or inactive',
      });
    }

    req.user = user;

    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'Not authorised, token failed',
    });
  }
};

// Check whether the logged-in user has the required role
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You do not have permission to perform this action',
      });
    }

    next();
  };
};

module.exports = {
  protect,
  authorize,
};
