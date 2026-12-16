const express = require('express');
const { body, param } = require('express-validator');
const UrgentRequest = require('../models/UrgentRequest');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { recordAccess } = require('../services/accessLogger');
const { HELPLINES } = require('../config/helplines');

const router = express.Router();

// POST /api/urgent — Student creates consent-gated urgent support request
router.post(
  '/',
  authenticate,
  authorize('student'),
  [
    body('consentGiven')
      .custom((v) => v === true || v === 'true')
      .withMessage('Explicit consent is required before sending an urgent support request.'),
    body('message')
      .trim()
      .isLength({ min: 3, max: 1500 })
      .withMessage('Please provide a brief message (3–1500 characters).'),
    body('source').optional().isIn(['urgent_form', 'phq9_item9', 'assistant_escalation']),
    body('preferredContact').optional().isIn(['phone', 'email', 'in_person', 'campus_callback'])
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const request = await UrgentRequest.create({
        studentId: req.user._id,
        consentGiven: true,
        consentTimestamp: new Date(),
        source: req.body.source || 'urgent_form',
        preferredContact: req.body.preferredContact || 'phone',
        message: req.body.message,
        status: 'open'
      });

      return res.status(201).json({
        urgentRequest: request,
        helplines: HELPLINES
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/urgent/mine — Student tracks own urgent requests
router.get('/mine', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const requests = await UrgentRequest.find({ studentId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('assignedCounsellorId', 'name specialization');
    return res.json({ urgentRequests: requests, helplines: HELPLINES });
  } catch (err) {
    return next(err);
  }
});

// GET /api/urgent/queue — Counsellor urgent queue (Admin CANNOT access message text!)
router.get('/queue', authenticate, authorize('counsellor'), async (req, res, next) => {
  try {
    const requests = await UrgentRequest.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('studentId', 'name email department yearOfStudy phone')
      .populate('assignedCounsellorId', 'name');

    // Record access log for viewed student urgent items
    const seenStudents = new Set();
    for (const item of requests) {
      const sid = item.studentId && item.studentId._id ? String(item.studentId._id) : null;
      if (sid && !seenStudents.has(sid)) {
        seenStudents.add(sid);
        await recordAccess({
          studentId: sid,
          counsellor: req.user,
          dataType: 'urgent_request_detail',
          recordCount: 1
        });
      }
    }

    return res.json({ urgentRequests: requests });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/urgent/queue/:id/status — Counsellor updates workflow status
router.patch(
  '/queue/:id/status',
  authenticate,
  authorize('counsellor'),
  [
    param('id').isMongoId(),
    body('status').isIn(['acknowledged', 'in_progress', 'resolved']),
    body('counsellorStatusNote').optional().trim().isLength({ max: 600 })
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const doc = await UrgentRequest.findById(req.params.id);
      if (!doc) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Urgent request not found.' }
        });
      }

      const { status, counsellorStatusNote } = req.body;
      doc.status = status;
      doc.assignedCounsellorId = req.user._id;
      if (counsellorStatusNote !== undefined) {
        doc.counsellorStatusNote = counsellorStatusNote;
      }

      const now = new Date();
      if (status === 'acknowledged' && !doc.acknowledgedAt) doc.acknowledgedAt = now;
      if (status === 'in_progress') {
        if (!doc.acknowledgedAt) doc.acknowledgedAt = now;
        if (!doc.inProgressAt) doc.inProgressAt = now;
      }
      if (status === 'resolved') {
        if (!doc.acknowledgedAt) doc.acknowledgedAt = now;
        if (!doc.inProgressAt) doc.inProgressAt = now;
        doc.resolvedAt = now;
      }

      await doc.save();

      const updated = await UrgentRequest.findById(doc._id)
        .populate('studentId', 'name email department yearOfStudy phone')
        .populate('assignedCounsellorId', 'name');

      return res.json({ urgentRequest: updated });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
