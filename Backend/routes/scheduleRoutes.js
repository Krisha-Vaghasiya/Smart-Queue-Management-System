
const express = require('express');

const {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  getDoctorLeaves,
  createDoctorLeave,
  deleteDoctorLeave,
  getLeaveRequests,
  reviewDoctorLeave,
} = require('../controllers/scheduleController');

const { protect } = require('../middleware/authMiddleware');
const { allow } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

// Regular doctor schedules
// All authenticated roles can view schedules.
// Only Super Admin can manage schedules.
router.route('/')
  .get(getSchedules)
  .post(allow('superadmin'), createSchedule);

// Super Admin: view all doctor leave requests
router.get(
  '/leave/requests',
  allow('superadmin'),
  getLeaveRequests
);

// Super Admin: approve or reject leave requests
router.put(
  '/leave/:id/review',
  allow('superadmin'),
  reviewDoctorLeave
);

// Doctor leave management
router.route('/leave')
  .get(allow('doctor'), getDoctorLeaves)
  .post(allow('doctor'), createDoctorLeave);

// Doctor can withdraw pending requests only.
// The controller enforces the pending-status check.
router.delete(
  '/leave/:id',
  allow('doctor'),
  deleteDoctorLeave
);

// Regular schedule editing
router.route('/:id')
  .put(allow('superadmin'), updateSchedule)
  .delete(allow('superadmin'), deleteSchedule);

module.exports = router;
