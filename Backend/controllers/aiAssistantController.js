
const { generateAssistantReply } = require('../services/aiAssistantService');

const faq = [
  {
    match: ['book', 'appointment', 'token'],
    reply:
      'To book a token, open Book Token, choose a department and available doctor, select an appointment date, enter your symptoms and confirm. You will receive your token number and queue information.',
  },
  {
    match: ['queue', 'position', 'wait', 'waiting time'],
    reply:
      'Your queue position updates as the doctor completes consultations. QTrack calculates your estimated waiting time using the queue information and the doctor’s average consultation duration. Open My Queue to check your latest status.',
  },
  {
    match: ['cancel', 'reschedule'],
    reply:
      'You can cancel an eligible token from My Queue. If your consultation has already started, contact hospital reception for assistance.',
  },
  {
    match: ['status', 'in progress', 'completed', 'waiting'],
    reply:
      'Waiting means you are in the queue. In Progress means your consultation has started. Completed means your consultation is finished, and Cancelled means your token has been cancelled.',
  },
  {
    match: ['emergency', 'urgent'],
    reply:
      'If you think your condition is urgent, contact hospital staff or local emergency services immediately. The AI Assistant cannot assess or assign emergency priority.',
  },
];

function fallbackReply(message) {
  const lower = message.toLowerCase();

  const matched = faq.find((item) =>
    item.match.some((keyword) => lower.includes(keyword))
  );

  return (
    matched?.reply ||
    'Sorry, the AI Assistant is temporarily unavailable. Please try again later or contact hospital reception for assistance.'
  );
}

exports.askAssistant = async (req, res) => {
  try {
    const message = String(req.body.message || '').trim();

    if (!message) {
      return res.status(400).json({
        message: 'Please type a question.',
      });
    }

    if (message.length > 800) {
      return res.status(400).json({
        message: 'Your question cannot exceed 800 characters.',
      });
    }

    try {
      const reply = await generateAssistantReply(message);

      return res.status(200).json({
        reply,
        fallback: false,
      });
    } catch (error) {
      console.error('Gemini Assistant Error:', error.message);

      if (error.message === 'Gemini API key is not configured.') {
        return res.status(503).json({
          message: 'AI Assistant is not configured. Please contact the administrator.',
        });
      }

      return res.status(200).json({
        reply: fallbackReply(message),
        fallback: true,
      });
    }
  } catch (error) {
    console.error('AI Assistant Controller Error:', error);

    return res.status(500).json({
      message: 'Something went wrong. Please try again.',
    });
  }
};
