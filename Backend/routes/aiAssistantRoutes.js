
const express = require('express');

const { askAssistant } = require('../controllers/aiAssistantController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Only authenticated users can access the AI Assistant.
router.post('/', protect, askAssistant);

module.exports = router;
