
const express = require('express');

const {
  getReceptionists,
  updateReceptionistStatus,
  deleteReceptionist,
} = require('../controllers/receptionistController');

const { protect } = require('../middleware/authMiddleware');
const { allow } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, allow('superadmin'));
router.get('/', getReceptionists);
router.put('/:id/status', updateReceptionistStatus);
router.delete('/:id', deleteReceptionist);

module.exports = router;
