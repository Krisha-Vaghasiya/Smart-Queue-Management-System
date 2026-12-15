
const express = require('express');

const {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');

const { protect } = require('../middleware/authMiddleware');
const { allow } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

// All authenticated users can view departments
router.route('/')
  .get(getDepartments)
  .post(allow('superadmin'), createDepartment);

// Only Super Admin can modify departments
router.route('/:id')
  .get(getDepartment)
  .put(allow('superadmin'), updateDepartment)
  .delete(allow('superadmin'), deleteDepartment);

module.exports = router;
