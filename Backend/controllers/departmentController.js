/* global require, exports */

const Department = require('../models/Department');
const Doctor = require('../models/Doctor');

// GET /api/departments
exports.getDepartments = async (req, res, next) => {
  try {
    const query = req.query.active === 'true' ? { isActive: true } : {};
    const departments = await Department.find(query).sort({ name: 1 });
    return res.json(departments);
  } catch (error) {
    return next(error);
  }
};

// GET /api/departments/:id
exports.getDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found' });
    const doctors = await Doctor.find({ departmentId: department._id }).select('name specialization isAvailable');
    return res.json({ ...department.toObject(), doctors });
  } catch (error) {
    return next(error);
  }
};

// POST /api/departments — admin only
exports.createDepartment = async (req, res, next) => {
  try {
    if (!req.body.name) return res.status(400).json({ message: 'Department name is required' });
    const exists = await Department.findOne({ name: req.body.name });
    if (exists) return res.status(409).json({ message: 'A department with this name already exists' });
    const department = await Department.create(req.body);
    return res.status(201).json(department);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/departments/:id
exports.updateDepartment = async (req, res, next) => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!department) return res.status(404).json({ message: 'Department not found' });
    return res.json(department);
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/departments/:id — blocked while doctors are assigned
exports.deleteDepartment = async (req, res, next) => {
  try {
    const doctors = await Doctor.countDocuments({ departmentId: req.params.id });
    if (doctors > 0) {
      return res.status(409).json({ message: 'Department still has doctors assigned. Reassign them first.' });
    }
    const department = await Department.findByIdAndDelete(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found' });
    return res.json({ message: 'Department removed' });
  } catch (error) {
    return next(error);
  }
};