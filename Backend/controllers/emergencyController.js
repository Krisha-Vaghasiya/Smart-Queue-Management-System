
/**
 * HTTP boundary for emergency management.
 * Rules and business logic live in services/emergencyService.
 */

const emergencyService = require("../services/emergencyService");
const { ok, created } = require("../utils/sendResponse");

// POST /api/emergency
// POST /api/emergency
exports.registerCase = async (req, res, next) => {
  try {
    const result = await emergencyService.register(
      req.body,
      req.user,
      req.app.get("io")
    );

    return created(res, result);
  } catch (error) {
    return next(error);
  }
};

// GET /api/emergency
exports.board = async (req, res, next) => {
  try {
    const result = await emergencyService.board(req.user);

    return ok(res, result);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/emergency/:id/assess
exports.assessCase = async (req, res, next) => {
  try {
    const result = await emergencyService.assess(
      req.params.id,
      req.body,
      req.user,
      req.app.get('io')
    );

    return ok(res, result);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/emergency/:id
exports.updateCase = async (req, res, next) => {
  try {
    const result = await emergencyService.update(
      req.params.id,
      req.body,
      req.user
    );

    return ok(res, result);
  } catch (error) {
    return next(error);
  }
};
