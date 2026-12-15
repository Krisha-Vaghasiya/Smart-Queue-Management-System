
const express = require('express');

const {
  downloadSuperAdminReport,
  downloadReceptionistReport,
} = require('../controllers/reportController');

const { protect } = require('../middleware/authMiddleware');
const { allow } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

// Super Admin: download hospital-wide PDF report.
router.get(
  '/superadmin',
  allow('superadmin'),
  downloadSuperAdminReport
);

// Receptionist: download daily operational PDF report.
router.get(
  '/receptionist',
  allow('receptionist'),
  downloadReceptionistReport
);

module.exports = router;
