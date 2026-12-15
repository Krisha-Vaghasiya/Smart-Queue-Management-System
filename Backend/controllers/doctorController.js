/* global require, exports */

const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const Token = require('../models/Token');
const User = require('../models/User');
const DoctorSchedule = require('../models/DoctorSchedule');
const queueService = require('../services/queueService');

// GET /api/doctors?departmentId=&available=
exports.getDoctors = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.departmentId) query.departmentId = req.query.departmentId;
    if (req.query.available === 'true') query.isAvailable = true;
    const doctors = await Doctor.find(query).populate('departmentId', 'name location').sort({ name: 1 });
    return res.json(doctors);
  } catch (error) {
    return next(error);
  }
};

// GET /api/doctors/:id
exports.getDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate('departmentId', 'name');
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    return res.json(doctor);
  } catch (error) {
    return next(error);
  }
};

// POST /api/doctors — admin only
exports.createDoctor = async (req, res, next) => {
  try {
    const department = await Department.findById(req.body.departmentId);
    if (!department) return res.status(400).json({ message: 'Department not found' });
    const { name, email, departmentId, specialization, qualification, avgConsultationMinutes } = req.body;
    const doctor = await Doctor.create({ name, email, departmentId, specialization, qualification, avgConsultationMinutes });
    return res.status(201).json(doctor);
  } catch (error) {
    return next(error);
  }
};



// PUT /api/doctors/:id
exports.updateDoctor = async (req, res, next) => {
  try {
    const ADMIN_FIELDS = [
      'name',
      'email',
      'departmentId',
      'specialization',
      'qualification',
      'isAvailable',
      'avgConsultationMinutes',
    ];

    const DOCTOR_FIELDS = [
      'name',
      'email',
      'specialization',
      'qualification',
    ];

    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor not found',
      });
    }

    // Doctor can update only their own profile.
    if (req.user.role === 'doctor') {
      if (String(doctor.user) !== String(req.user._id)) {
        return res.status(403).json({
          message: 'You can only update your own profile',
        });
      }
    }

    // Super Admin has full editing permissions.
    const allowed =
      req.user.role === 'superadmin'
        ? ADMIN_FIELDS
        : DOCTOR_FIELDS;

    const changes = Object.fromEntries(
      Object.entries(req.body).filter(([key]) =>
        allowed.includes(key)
      )
    );

    // Validate department if it is being changed.
    if (changes.departmentId) {
      const department = await Department.findById(
        changes.departmentId
      );

      if (!department) {
        return res.status(400).json({
          message: 'Department not found',
        });
      }
    }

    // Normalize and validate email.
    if (changes.email !== undefined) {
      changes.email = String(changes.email).trim().toLowerCase();

      if (!changes.email) {
        return res.status(400).json({
          message: 'Email is required',
        });
      }

      if (doctor.user) {
        const existingUser = await User.findOne({
          email: changes.email,
          _id: { $ne: doctor.user },
        });

        if (existingUser) {
          return res.status(409).json({
            message: 'This email is already registered',
          });
        }

        const user = await User.findById(doctor.user);

        if (!user) {
          return res.status(404).json({
            message: 'Linked user account not found',
          });
        }

        user.email = changes.email;
        await user.save();
      } else if (req.user.role === 'doctor') {
        return res.status(400).json({
          message: 'No login account is linked to this doctor',
        });
      }
    }

    Object.assign(doctor, changes);

    await doctor.save();

    const updatedDoctor = await Doctor.findById(doctor._id)
      .populate('departmentId', 'name location');

    return res.json(updatedDoctor);
  } catch (error) {
    return next(error);
  }
};


// DELETE /api/doctors/:id — blocked while active tokens exist
exports.deleteDoctor = async (req, res, next) => {
  try {
    const active = await Token.countDocuments({
      doctorId: req.params.id,
      status: { $in: ['waiting', 'in_progress'] },
    });
    if (active > 0) {
      return res.status(409).json({ message: 'Doctor has active tokens. Reassign them first.' });
    }
    const doctor = await Doctor.findByIdAndDelete(req.params.id);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    // Remove the linked login (and schedules) so the account is not orphaned.
    if (doctor.user) await User.deleteOne({ _id: doctor.user, role: 'doctor' });
    await DoctorSchedule.deleteMany({ doctorId: doctor._id });
    return res.json({ message: 'Doctor removed' });
  } catch (error) {
    return next(error);
  }
};


// GET /api/doctors/queue
exports.doctorQueue = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({
      user: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        message: 'Doctor profile not found',
      });
    }

    // Doctor can view only their own queue.
    const result = await queueService.doctorSnapshot(doctor._id);

    return res.json(result);
  } catch (error) {
    return next(error);
  }
};
