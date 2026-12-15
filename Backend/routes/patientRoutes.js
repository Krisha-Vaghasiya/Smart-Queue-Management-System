
const express = require('express');

const {
  createPatient,
  getPatients,
  getPatient,
  updatePatient,
  deletePatient,
} = require('../controllers/patientController');

const { protect } = require('../middleware/authMiddleware');
const { allow } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .post(createPatient)
  .get(getPatients);

router.route('/:id')
  .get(getPatient)
  .put(updatePatient)
  .delete(allow('receptionist'), deletePatient);

module.exports = router;
