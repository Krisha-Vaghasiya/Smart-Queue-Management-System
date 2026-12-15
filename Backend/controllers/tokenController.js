
/**
 * HTTP boundary for tokens and queue management.
 * Business logic lives in tokenService, lateArrivalService,
 * and queueService.
 */

const tokenService = require("../services/tokenService");
const lateArrivalService = require("../services/lateArrivalService");
const queueService = require("../services/queueService");
const Token = require("../models/Token");
const Doctor = require("../models/Doctor");
const { ok, created } = require("../utils/sendResponse");

// POST /api/tokens
exports.createToken = async (req, res, next) => {
  try {
    const token = await tokenService.book(req.body, req.user);
    return created(res, token);
  } catch (error) {
    return next(error);
  }
};

// GET /api/tokens
exports.getTokens = async (req, res, next) => {
  try {
    const tokens = await tokenService.list(req.query, req.user);
    return ok(res, tokens);
  } catch (error) {
    return next(error);
  }
};

// GET /api/tokens/:id
exports.getToken = async (req, res, next) => {
  try {
    const token = await tokenService.getById(req.params.id);

    const role = req.user.role;

    // Patient can view only their own token.
    if (role === "patient") {
      const isOwner =
        String(token.patientId?.userId) === String(req.user._id);

      if (!isOwner) {
        return res.status(403).json({
          message: "Not allowed to view this token",
        });
      }
    }

    // Doctor can view only tokens assigned to them.
    if (role === "doctor") {
      const doctor = await Doctor.findOne({
        user: req.user._id,
      }).select("_id");

      if (
        !doctor ||
        String(token.doctorId?._id) !== String(doctor._id)
      ) {
        return res.status(403).json({
          message: "Not allowed to view this token",
        });
      }
    }

    // Receptionist and Super Admin can view token details.
    return ok(res, token);
  } catch (error) {
    return next(error);
  }
};

// GET /api/tokens/my-queue
exports.myQueue = async (req, res, next) => {
  try {
    const result = await tokenService.myQueue(req.user._id);
    return ok(res, result);
  } catch (error) {
    return next(error);
  }
};

// GET /api/tokens/doctor/:doctorId
exports.doctorQueue = async (req, res, next) => {
  try {
    let doctorId;

    if (req.user.role === "receptionist") {
      // Receptionist can select a doctor and view their queue.
      doctorId = req.params.doctorId;
    } else if (req.user.role === "doctor") {
      // Doctor can view only their own queue.
      const doctor = await Doctor.findOne({
        user: req.user._id,
      }).select("_id");

      if (!doctor) {
        return res.status(404).json({
          message: "Doctor profile not found",
        });
      }

      doctorId = doctor._id;
    } else {
      return res.status(403).json({
        message: "Not allowed to view this queue",
      });
    }

    const result = await queueService.doctorSnapshot(doctorId);
    return ok(res, result);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/tokens/:id/status
exports.updateStatus = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);

    if (!token) {
      return res.status(404).json({
        message: "Token not found",
      });
    }

    const result = await tokenService.updateStatus(token, {
      action: req.body.action,
      actor: req.user,
    });

    return ok(res, result);
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/tokens/:id/arrival
 * action: "checkin" | "rejoin"
 * Applies the 30-minute late-arrival policy.
 */

exports.recordArrival = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);

    if (!token) {
      return res.status(404).json({
        message: "Token not found",
      });
    }

    // Only Receptionist and the assigned Doctor can manage arrival.
    // Only Receptionists can confirm patient arrival.
if (req.user.role !== "receptionist") {
  return res.status(403).json({
    message: "Only receptionists can confirm patient arrival",
  });
}

    // Emergency patients do not follow the late-arrival policy.
    if (token.priority === "emergency") {
      return res.status(409).json({
        message:
          "Emergency patients are assessed by clinical staff and do not follow the late-arrival policy",
      });
    }

    const action = req.body.action || "checkin";

    if (action === "checkin") {
      const result = await lateArrivalService.checkIn(
        token,
        req.body.arrivalAt,
        req.user
      );

      return ok(res, result);
    }

    if (action === "rejoin") {
      const result = await lateArrivalService.rejoin(
        token,
        req.user
      );

      return ok(res, result);
    }

    return res.status(400).json({
      message: "Action must be checkin or rejoin",
    });
  } catch (error) {
    return next(error);
  }
};
