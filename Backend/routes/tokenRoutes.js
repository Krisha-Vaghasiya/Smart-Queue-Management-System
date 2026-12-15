
const express = require("express");

const {
  createToken,
  getTokens,
  getToken,
  myQueue,
  doctorQueue,
  updateStatus,
  recordArrival,
} = require("../controllers/tokenController");

const { protect } = require("../middleware/authMiddleware");
const { allow } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

// All token routes require authentication.
router.use(protect);

// Patient can view their own queue.
router.get(
  "/my-queue",
  allow("patient"),
  myQueue
);

// Doctor can view their own queue.
// Receptionist can view a selected doctor's queue.
router.get(
  "/doctor/:doctorId",
  allow("doctor", "receptionist"),
  doctorQueue
);

// Token listing and booking.
router
  .route("/")
  .get(
    allow("receptionist", "superadmin"),
    getTokens
  )
  .post(
    allow("patient", "receptionist"),
    validate({
      patientId: "objectId",
      doctorId: "objectId",
      departmentId: "objectId",
    }),
    createToken
  );

// Individual token details.
router.get(
  "/:id",
  allow("patient", "doctor", "receptionist", "superadmin"),
  getToken
);

// Token status: start, complete, cancel.
// Patient can cancel their own token.
router.put(
  "/:id/status",
  allow("patient", "doctor", "receptionist"),
  updateStatus
);

// Late arrival: check-in or rejoin.
router.put(
  "/:id/arrival",
  allow("receptionist", "doctor"),
  recordArrival
);

module.exports = router;
