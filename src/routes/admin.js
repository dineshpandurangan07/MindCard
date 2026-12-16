const express = require('express');
const bcrypt = require('bcryptjs');
const { body, param } = require('express-validator');
const User = require('../models/User');
const MoodEntry = require('../models/MoodEntry');
const Assessment = require('../models/Assessment');
const Appointment = require('../models/Appointment');
const UrgentRequest = require('../models/UrgentRequest');
const Resource = require('../models/Resource');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();
const BCRYPT_ROUNDS = 12;
const K_ANONYMITY_THRESHOLD = 10;

// Strictly Admin only. Admins NEVER receive journals, assessment answers,
// urgent escalation message text, or counsellor session notes.
router.use(authenticate, authorize('admin'));

// GET /api/admin/overview — Counts & workflow status only
router.get('/overview', async (req, res, next) => {
  try {
    const [
      studentCount,
      counsellorCount,
      adminCount,
      resourceCount,
      moodCount,
      assessmentCount,
      appointmentStatusRows,
      urgentStatusRows
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'counsellor' }),
      User.countDocuments({ role: 'admin' }),
      Resource.countDocuments({}),
      MoodEntry.countDocuments({}),
      Assessment.countDocuments({}),
      Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      UrgentRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
    ]);

    const toMap = (rows) =>
      rows.reduce((acc, row) => {
        acc[row._id] = row.count;
        return acc;
      }, {});

    return res.json({
      counts: {
        students: studentCount,
        counsellors: counsellorCount,
        admins: adminCount,
        resources: resourceCount,
        moodEntriesTotal: moodCount,
        assessmentsTotal: assessmentCount
      },
      appointmentsByStatus: toMap(appointmentStatusRows),
      urgentByStatus: toMap(urgentStatusRows)
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/campus-pulse — k-anonymous (>= 10 students per group) aggregated stats only
router.get('/campus-pulse', async (req, res, next) => {
  try {
    // Only include active students who have NOT opted out of anonymous campus pulse
    const optedInStudents = await User.find({
      role: 'student',
      isActive: true,
      'privacySettings.anonymousCampusPulse': { $ne: false }
    }).select('_id department');

    const deptMap = new Map();
    for (const s of optedInStudents) {
      const dept = (s.department || 'General').trim() || 'General';
      if (!deptMap.has(dept)) deptMap.set(dept, []);
      deptMap.get(dept).push(s._id);
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const visibleGroups = [];
    let suppressedGroupCount = 0;

    for (const [department, studentIds] of deptMap.entries()) {
      if (studentIds.length < K_ANONYMITY_THRESHOLD) {
        suppressedGroupCount += 1;
        continue;
      }

      const [moodStats, assessmentStats] = await Promise.all([
        MoodEntry.aggregate([
          { $match: { userId: { $in: studentIds }, entryDate: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: null,
              avgMoodScore: { $avg: '$moodScore' },
              totalCheckIns: { $sum: 1 }
            }
          }
        ]),
        Assessment.aggregate([
          { $match: { userId: { $in: studentIds }, createdAt: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: '$severity',
              count: { $sum: 1 }
            }
          }
        ])
      ]);

      visibleGroups.push({
        department,
        studentCount: studentIds.length,
        avgMoodScore: moodStats[0] ? Number(moodStats[0].avgMoodScore.toFixed(2)) : null,
        moodCheckIns30d: moodStats[0] ? moodStats[0].totalCheckIns : 0,
        assessmentSeverityCounts30d: assessmentStats.reduce((acc, row) => {
          acc[row._id] = row.count;
          return acc;
        }, {})
      });
    }

    return res.json({
      minGroupSize: K_ANONYMITY_THRESHOLD,
      suppressedGroupCount,
      groups: visibleGroups
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/users — Safe user metadata only
router.get('/users', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role && ['student', 'counsellor', 'admin'].includes(String(req.query.role))) {
      filter.role = String(req.query.role);
    }

    const users = await User.find(filter)
      .select(
        'name email role department yearOfStudy specialization modes availableHours officeLocation isActive createdAt'
      )
      .sort({ createdAt: -1 })
      .limit(200);

    return res.json({
      users: users.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        yearOfStudy: u.yearOfStudy,
        specialization: u.specialization,
        modes: u.modes,
        availableHours: u.availableHours,
        officeLocation: u.officeLocation,
        isActive: u.isActive,
        createdAt: u.createdAt
      }))
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/users — Admin creates Counsellor or Admin (or Student)
router.post(
  '/users',
  [
    body('name').trim().isLength({ min: 2, max: 100 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8, max: 128 }),
    body('role').isIn(['student', 'counsellor', 'admin']),
    body('department').optional().trim().isLength({ max: 80 }),
    body('yearOfStudy').optional().trim().isLength({ max: 20 }),
    body('specialization').optional().trim().isLength({ max: 160 }),
    body('bio').optional().trim().isLength({ max: 600 }),
    body('availableHours').optional().trim().isLength({ max: 120 }),
    body('officeLocation').optional().trim().isLength({ max: 120 }),
    body('modes').optional().isArray()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const existing = await User.findOne({ email: req.body.email.toLowerCase() }).select('_id');
      if (existing) {
        return res.status(409).json({
          error: { code: 'EMAIL_EXISTS', message: 'A user with this email already exists.' }
        });
      }

      const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);
      const modes = Array.isArray(req.body.modes)
        ? req.body.modes.filter((m) => m === 'online' || m === 'offline')
        : ['online', 'offline'];

      const user = await User.create({
        name: req.body.name,
        email: req.body.email.toLowerCase(),
        passwordHash,
        role: req.body.role,
        department: req.body.department || 'General',
        yearOfStudy: req.body.yearOfStudy || (req.body.role === 'student' ? '1' : 'Staff'),
        specialization: req.body.specialization || '',
        bio: req.body.bio || '',
        availableHours: req.body.availableHours || 'Mon–Fri, 09:00–17:00',
        officeLocation: req.body.officeLocation || 'Student Wellness Centre',
        modes: modes.length > 0 ? modes : ['online', 'offline'],
        consent: {
          accepted: true,
          acceptedAt: new Date(),
          version: '1.0'
        }
      });

      return res.status(201).json({ user: /** @type {any} */ (user).toSafeProfile() });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/admin/users/:id/status
router.patch(
  '/users/:id/status',
  [param('id').isMongoId(), body('isActive').isBoolean()],
  handleValidation,
  async (req, res, next) => {
    try {
      if (String(req.params.id) === String(req.user._id) && req.body.isActive === false) {
        return res.status(400).json({
          error: {
            code: 'CANNOT_DEACTIVATE_SELF',
            message: 'You cannot deactivate your own active admin account.'
          }
        });
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { isActive: req.body.isActive },
        { new: true }
      );
      if (!user) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'User not found.' }
        });
      }
      return res.json({ user: /** @type {any} */ (user).toSafeProfile() });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/admin/escalations — Workflow status ONLY (NEVER returns message text or student identity)
router.get('/escalations', async (req, res, next) => {
  try {
    const items = await UrgentRequest.find({})
      .select('status source assignedCounsellorId createdAt acknowledgedAt inProgressAt resolvedAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('assignedCounsellorId', 'name');

    return res.json({ escalations: items });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/escalations/:id/assign — Assign counsellor without viewing escalation text
router.patch(
  '/escalations/:id/assign',
  [param('id').isMongoId(), body('counsellorId').isMongoId()],
  handleValidation,
  async (req, res, next) => {
    try {
      const counsellor = await User.findOne({
        _id: req.body.counsellorId,
        role: 'counsellor',
        isActive: true
      }).select('_id name');

      if (!counsellor) {
        return res.status(404).json({
          error: { code: 'COUNSELLOR_NOT_FOUND', message: 'Active counsellor not found.' }
        });
      }

      const updated = await UrgentRequest.findByIdAndUpdate(
        req.params.id,
        { assignedCounsellorId: counsellor._id },
        { new: true }
      )
        .select('status source assignedCounsellorId createdAt acknowledgedAt inProgressAt resolvedAt')
        .populate('assignedCounsellorId', 'name');

      if (!updated) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Escalation workflow item not found.' }
        });
      }

      return res.json({ escalation: updated });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
