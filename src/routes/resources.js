const express = require('express');
const { body, param } = require('express-validator');
const Resource = require('../models/Resource');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

const CATEGORIES = ['stress', 'sleep', 'anxiety', 'study', 'relationships', 'crisis', 'mindfulness'];

// GET /api/resources — Public (no login needed)
router.get('/', async (req, res, next) => {
  try {
    const { q = '', category = '', language = '' } = req.query;
    const filter = { isPublished: true };

    if (category && CATEGORIES.includes(String(category))) {
      filter.category = String(category);
    }
    if (language && ['en', 'ta', 'hi'].includes(String(language))) {
      filter.language = { $in: [String(language), 'all'] };
    }
    if (q && String(q).trim().length > 0) {
      const escaped = String(q)
        .trim()
        .slice(0, 80)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ title: regex }, { summary: regex }, { content: regex }];
    }

    const resources = await Resource.find(filter).sort({ createdAt: -1 }).limit(100);
    return res.json({ resources });
  } catch (err) {
    return next(err);
  }
});

// GET /api/resources/:id — Public
router.get('/:id', [param('id').isMongoId()], handleValidation, async (req, res, next) => {
  try {
    const resource = await Resource.findOne({ _id: req.params.id, isPublished: true });
    if (!resource) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Resource not found.' }
      });
    }
    return res.json({ resource });
  } catch (err) {
    return next(err);
  }
});

// Admin CRUD
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('title').trim().isLength({ min: 3, max: 160 }),
    body('summary').trim().isLength({ min: 5, max: 400 }),
    body('content').trim().isLength({ min: 10, max: 6000 }),
    body('category').isIn(CATEGORIES),
    body('language').optional().isIn(['en', 'ta', 'hi', 'all']),
    body('readTimeMinutes').optional().isInt({ min: 1, max: 60 }),
    body('externalUrl').optional().trim().isLength({ max: 400 })
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const resource = await Resource.create({
        title: req.body.title,
        summary: req.body.summary,
        content: req.body.content,
        category: req.body.category,
        language: req.body.language || 'en',
        readTimeMinutes: Number(req.body.readTimeMinutes || 4),
        externalUrl: req.body.externalUrl || '',
        isPublished: req.body.isPublished !== false,
        createdBy: req.user._id
      });
      return res.status(201).json({ resource });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    param('id').isMongoId(),
    body('title').optional().trim().isLength({ min: 3, max: 160 }),
    body('summary').optional().trim().isLength({ min: 5, max: 400 }),
    body('content').optional().trim().isLength({ min: 10, max: 6000 }),
    body('category').optional().isIn(CATEGORIES),
    body('language').optional().isIn(['en', 'ta', 'hi', 'all']),
    body('isPublished').optional().isBoolean()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const allowed = [
        'title',
        'summary',
        'content',
        'category',
        'language',
        'readTimeMinutes',
        'externalUrl',
        'isPublished'
      ];
      const update = {};
      for (const k of allowed) {
        if (req.body[k] !== undefined) update[k] = req.body[k];
      }
      const resource = await Resource.findByIdAndUpdate(req.params.id, update, {
        new: true,
        runValidators: true
      });
      if (!resource) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Resource not found.' }
        });
      }
      return res.json({ resource });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isMongoId()],
  handleValidation,
  async (req, res, next) => {
    try {
      const deleted = await Resource.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Resource not found.' }
        });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
