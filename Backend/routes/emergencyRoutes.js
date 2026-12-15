
const express = require("express");

const {
  registerCase,
  board,
  assessCase,
  updateCase,
} = require("../controllers/emergencyController");

const { protect } = require("../middleware/authMiddleware");
const { allow } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validationMiddleware");

const router = express.Router();

router.use(protect);

// View emergency board
// Super Admin has read-only access to dashboard statistics.
router
  .route("/")
  .get(allow("doctor", "receptionist", "superadmin", "admin"), board)
  .post(
    allow("receptionist", "admin"),
    validate({
      departmentId: "objectId",
      emergencyReason: "string",
    }),
    registerCase
  );

// Only doctors can assess emergency cases.
router.put(
  "/:id/assess",
  allow("doctor"),
  assessCase
);

// Update emergency case
router.put(
  "/:id",
  allow("doctor", "admin"),
  updateCase
);

module.exports = router;
