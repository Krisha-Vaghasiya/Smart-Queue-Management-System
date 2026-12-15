
const mongoose = require('mongoose');
const User = require('../models/User');

// GET /api/receptionists
// Get all receptionist accounts
exports.getReceptionists = async (req, res, next) => {
  try {
    const receptionists = await User.find({ role: 'receptionist' })
      .select('_id email role isActive createdAt updatedAt')
      .sort({ createdAt: -1 });

    return res.json(receptionists);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/receptionists/:id/status
// Activate or deactivate a receptionist
exports.updateReceptionistStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid receptionist ID',
      });
    }

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        message: 'isActive must be true or false',
      });
    }

    const receptionist = await User.findOne({
      _id: id,
      role: 'receptionist',
    });

    if (!receptionist) {
      return res.status(404).json({
        message: 'Receptionist not found',
      });
    }

    receptionist.isActive = isActive;
    await receptionist.save();

    return res.json({
      message: `Receptionist ${isActive ? 'activated' : 'deactivated'} successfully`,
      receptionist: {
        _id: receptionist._id,
        email: receptionist.email,
        role: receptionist.role,
        isActive: receptionist.isActive,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/receptionists/:id
// Delete a receptionist account
exports.deleteReceptionist = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid receptionist ID',
      });
    }

    const receptionist = await User.findOne({
      _id: id,
      role: 'receptionist',
    });

    if (!receptionist) {
      return res.status(404).json({
        message: 'Receptionist not found',
      });
    }

    await User.findByIdAndDelete(id);

    return res.json({
      message: 'Receptionist account deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};
