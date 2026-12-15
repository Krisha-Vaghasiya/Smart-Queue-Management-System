
const express = require('express');

const {
  getDoctors,
  getDoctor,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  doctorQueue,
} = require('../controllers/doctorController');

const { protect } = require('../middleware/authMiddleware');
const { allow } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

// View doctors: all authenticated roles
router.route('/')
  .get(getDoctors)
  .post(allow('superadmin'), createDoctor);

// Doctor's own queue
router.get('/queue', allow('doctor'), doctorQueue);

// Individual doctor
router.route('/:id')
  .get(getDoctor)
  .put(allow('superadmin', 'doctor'), updateDoctor)
  .delete(allow('superadmin'), deleteDoctor);

module.exports = router;
