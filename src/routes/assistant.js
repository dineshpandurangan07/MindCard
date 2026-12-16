const express = require('express');
const { body } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const { assistantLimiter } = require('../middleware/rateLimit');
const { handleValidation } = require('../middleware/validate');
const { isLlmConfigured } = require('../config/env');
const { HELPLINES } = require('../config/helplines');
const { generateWellnessReply } = require('../services/assistantService');

const router = express.Router();

router.use(authenticate, authorize('student'));

// GET /api/assistant/status
router.get('/status', (req, res) => {
  return res.json({
    llmConfigured: isLlmConfigured(),
    helplines: HELPLINES,
    aiDisclosure:
      'MindCare Assistant is an AI wellness companion. It never diagnoses conditions or prescribes medication.'
  });
});

// POST /api/assistant/chat
router.post(
  '/chat',
  assistantLimiter,
  [
    body('message')
      .trim()
      .isLength({ min: 1, max: 1500 })
      .withMessage('Message must be 1–1500 characters.'),
    body('language').optional().isIn(['en', 'ta', 'hi']),
    body('history').optional().isArray({ max: 10 })
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const result = await generateWellnessReply({
        message: req.body.message,
        language: req.body.language || req.user.preferredLanguage || 'en',
        history: req.body.history || []
      });

      if (result.crisisTriggered) {
        return res.json(result);
      }

      if (!result.llmConfigured) {
        return res.status(503).json({
          llmConfigured: false,
          error: {
            code: 'LLM_NOT_CONFIGURED',
            message:
              'AI Wellness Chat is currently disabled because LLM_API_KEY is not configured on this server.'
          }
        });
      }

      return res.json(result);
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
