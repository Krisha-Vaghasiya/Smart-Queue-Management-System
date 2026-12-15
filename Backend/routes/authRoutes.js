
const express = require('express');

const {
  signup,
  login,
  me,
  logout,
  createStaff,
  googleLogin,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');

const { protect } = require('../middleware/authMiddleware');
const { allow } = require('../middleware/roleMiddleware');

const router = express.Router();

// Public authentication
router.post('/signup', signup);
router.post('/login', login);
router.post('/google', googleLogin);

// Password reset
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected authentication
router.get('/me', protect, me);
router.post('/logout', protect, logout);

// Only Super Admin can create Doctor and Receptionist accounts
router.post('/users', protect, allow('superadmin'), createStaff);

module.exports = router;
