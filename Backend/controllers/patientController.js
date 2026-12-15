
const Patient = require('../models/Patient');

const FIELDS = ['fullName', 'email', 'age', 'bloodGroup', 'phone', 'address'];

const isReceptionist = (user) => user.role === 'receptionist';

const pick = (body) =>
  Object.fromEntries(
    FIELDS
      .filter((key) => body[key] !== undefined)
      .map((key) => [key, body[key]])
  );

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/patients
exports.createPatient = async (req, res, next) => {
  try {
    if (req.user.role === 'superadmin') {
      return res.status(403).json({
        message: 'Superadmin cannot create patient records',
      });
    }

    const payload = pick(req.body);

    if (payload.bloodGroup === '') {
      delete payload.bloodGroup;
    }

    // Link patient-created profiles to their own account.
    // Receptionist-created records are not linked to the receptionist.
    if (!isReceptionist(req.user)) {
      payload.userId = req.user._id;
    }

    if (payload.userId) {
      const existing = await Patient.findOne({
        userId: payload.userId,
      });

      if (existing) {
        return res.status(409).json({
          message: 'A patient profile already exists',
        });
      }
    }

    const patient = await Patient.create(payload);

    return res.status(201).json(patient);
  } catch (error) {
    return next(error);
  }
};

// GET /api/patients
exports.getPatients = async (req, res, next) => {
  try {
    if (req.user.role === 'superadmin') {
      return res.status(403).json({
        message: 'Superadmin cannot view patient records',
      });
    }

    const query = isReceptionist(req.user)
      ? {}
      : { userId: req.user._id };

    if (req.query.search) {
      query.fullName = {
        $regex: escapeRegex(String(req.query.search)),
        $options: 'i',
      };
    }

    const patients = await Patient.find(query).sort({ fullName: 1 });

    return res.json(patients);
  } catch (error) {
    return next(error);
  }
};

// GET /api/patients/:id
exports.getPatient = async (req, res, next) => {
  try {
    if (req.user.role === 'superadmin') {
      return res.status(403).json({
        message: 'Superadmin cannot view patient records',
      });
    }

    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        message: 'Patient not found',
      });
    }

    if (
      !isReceptionist(req.user) &&
      String(patient.userId) !== String(req.user._id)
    ) {
      return res.status(403).json({
        message: 'Not allowed to view this record',
      });
    }

    return res.json(patient);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/patients/:id
exports.updatePatient = async (req, res, next) => {
  try {
    if (req.user.role === 'superadmin') {
      return res.status(403).json({
        message: 'Superadmin cannot update patient records',
      });
    }

    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        message: 'Patient not found',
      });
    }

    if (
      !isReceptionist(req.user) &&
      String(patient.userId) !== String(req.user._id)
    ) {
      return res.status(403).json({
        message: 'Not allowed to edit this record',
      });
    }

    const update = pick(req.body);

    if (update.bloodGroup === '') {
      delete update.bloodGroup;
    }

    Object.assign(patient, update);

    await patient.save();

    return res.json(patient);
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/patients/:id
exports.deletePatient = async (req, res, next) => {
  try {
    if (!isReceptionist(req.user)) {
      return res.status(403).json({
        message: 'Only receptionist can delete patient records',
      });
    }

    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        message: 'Patient not found',
      });
    }

    await patient.deleteOne();

    return res.json({
      message: 'Patient removed',
    });
  } catch (error) {
    return next(error);
  }
};
