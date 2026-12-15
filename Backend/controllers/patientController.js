const Patient = require('../models/Patient');

const FIELDS = ['fullName', 'email', 'age', 'bloodGroup', 'phone', 'address'];
const pick = (body) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/patients

exports.createPatient = async (req, res, next) => {
  try {
    const payload = pick(req.body);
    if (payload.bloodGroup === '') delete payload.bloodGroup;

    if (req.user.role !== "admin") {
      payload.userId = req.user._id;
    } else if (req.body.userId) {
      payload.userId = req.body.userId;
    }

    // Check duplicates only when a userId exists.
    if (payload.userId) {
      const existing = await Patient.findOne({
        userId: payload.userId,
      });

      if (existing) {
        return res.status(409).json({
          message: "A patient profile already exists",
        });
      }
    }

    const patient = await Patient.create(payload);

    return res.status(201).json(patient);
  } catch (error) {
    return next(error);
  }
};


// GET /api/patients — admin sees all, a patient sees only their own record
exports.getPatients = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { userId: req.user._id };
    if (req.query.search) {
      query.fullName = { $regex: escapeRegex(String(req.query.search)), $options: 'i' };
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
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    if (req.user.role !== 'admin' && String(patient.userId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed to view this record' });
    }
    return res.json(patient);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/patients/:id
exports.updatePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    if (req.user.role !== 'admin' && String(patient.userId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed to edit this record' });
    }
    const update = pick(req.body);
    if (update.bloodGroup === '') delete update.bloodGroup;
    Object.assign(patient, update);
    await patient.save();
    return res.json(patient);
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/patients/:id — admin only
exports.deletePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    await patient.deleteOne();
    return res.json({ message: 'Patient removed' });
  } catch (error) {
    return next(error);
  }
};