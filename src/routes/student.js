const express = require('express');
const bcrypt = require('bcryptjs');
const { body, param } = require('express-validator');
const User = require('../models/User');
const MoodEntry = require('../models/MoodEntry');
const { MOOD_SCORES } = require('../models/MoodEntry');
const Assessment = require('../models/Assessment');
const Appointment = require('../models/Appointment');
const UrgentRequest = require('../models/UrgentRequest');
const SafetyPlan = require('../models/SafetyPlan');
const AccessLog = require('../models/AccessLog');
const { HELPLINES } = require('../config/helplines');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const {
  getInstrumentsPayload,
  scorePhq9,
  scoreGad7,
  scoreAcademicPressure
} = require('../services/assessmentsData');

const router = express.Router();

router.use(authenticate, authorize('student'));

// GET /api/student/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const userId = req.user._id;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [todayMood, nextAppointment, latestAssessment, openUrgentCount] = await Promise.all([
      MoodEntry.findOne({ userId, entryDate: { $gte: startOfToday } }).sort({ entryDate: -1 }),
      Appointment.findOne({
        studentId: userId,
        status: { $in: ['pending', 'approved', 'rescheduled'] },
        scheduledFor: { $gte: new Date() }
      })
        .sort({ scheduledFor: 1 })
        .populate('counsellorId', 'name specialization officeLocation modes'),
      Assessment.findOne({ userId }).sort({ createdAt: -1 }),
      UrgentRequest.countDocuments({ studentId: userId, status: { $ne: 'resolved' } })
    ]);

    let suggestedNextStepKey = 'dashboard.suggest.mood';
    if (openUrgentCount > 0) {
      suggestedNextStepKey = 'dashboard.suggest.urgentOpen';
    } else if (nextAppointment) {
      suggestedNextStepKey = 'dashboard.suggest.appointment';
    } else if (todayMood && ['anxious', 'sad', 'overwhelmed'].includes(todayMood.mood)) {
      suggestedNextStepKey = 'dashboard.suggest.breathing';
    } else if (!latestAssessment) {
      suggestedNextStepKey = 'dashboard.suggest.selfCheck';
    } else if (todayMood) {
      suggestedNextStepKey = 'dashboard.suggest.resources';
    }

    return res.json({
      greetingName: req.user.name,
      todayMood: todayMood || null,
      nextAppointment: nextAppointment || null,
      latestAssessment: latestAssessment || null,
      openUrgentCount,
      suggestedNextStepKey
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/student/assessments/questions
router.get('/assessments/questions', (req, res) => {
  return res.json({
    screeningOnlyDisclaimer:
      'Self-checks are educational screening tools only and never a clinical diagnosis.',
    instruments: getInstrumentsPayload()
  });
});

// POST /api/student/assessments
router.post(
  '/assessments',
  [
    body('type')
      .isIn(['phq9', 'gad7', 'academic_pressure'])
      .withMessage('Assessment type must be phq9, gad7, or academic_pressure.'),
    body('answers').isArray().withMessage('Answers must be an array of integers.'),
    body('sharedWithCounsellor').optional().isBoolean()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { type, answers } = req.body;
      const expectedLengths = { phq9: 9, gad7: 7, academic_pressure: 6 };
      const expectedLen = expectedLengths[type];

      if (answers.length !== expectedLen) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ANSWER_COUNT',
            message: `${type.toUpperCase()} requires exactly ${expectedLen} answers.`
          }
        });
      }

      const parsedAnswers = answers.map((n) => Number(n));
      if (parsedAnswers.some((n) => !Number.isInteger(n) || n < 0 || n > 3)) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ANSWER_VALUE',
            message: 'Each answer must be an integer between 0 and 3.'
          }
        });
      }

      let scored;
      if (type === 'phq9') scored = scorePhq9(parsedAnswers);
      else if (type === 'gad7') scored = scoreGad7(parsedAnswers);
      else scored = scoreAcademicPressure(parsedAnswers);

      const defaultShare = Boolean(req.user.privacySettings?.shareAssessmentsWithCounsellor);
      const sharedWithCounsellor =
        typeof req.body.sharedWithCounsellor === 'boolean'
          ? req.body.sharedWithCounsellor
          : defaultShare;

      const assessment = await Assessment.create({
        userId: req.user._id,
        type,
        answers: parsedAnswers,
        totalScore: scored.totalScore,
        maxScore: scored.maxScore,
        severity: scored.severity,
        item9Score: scored.item9Score,
        isValidatedInstrument: scored.isValidatedInstrument,
        sharedWithCounsellor,
        screeningDisclaimerAccepted: true
      });

      const item9Flagged = type === 'phq9' && scored.item9Score > 0;

      return res.status(201).json({
        assessment,
        screeningOnly: true,
        item9Flagged,
        // Strictly consent-gated: nobody is alerted automatically!
        autoAlertSent: false,
        helplines: item9Flagged ? HELPLINES : undefined
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/student/assessments
router.get('/assessments', async (req, res, next) => {
  try {
    const items = await Assessment.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50);
    return res.json({ assessments: items });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/student/assessments/:id/share
router.patch(
  '/assessments/:id/share',
  [param('id').isMongoId(), body('sharedWithCounsellor').isBoolean()],
  handleValidation,
  async (req, res, next) => {
    try {
      const assessment = await Assessment.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { sharedWithCounsellor: req.body.sharedWithCounsellor },
        { new: true }
      );
      if (!assessment) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Assessment record not found.' }
        });
      }
      return res.json({ assessment });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/student/moods
router.post(
  '/moods',
  [
    body('mood')
      .isIn(Object.keys(MOOD_SCORES))
      .withMessage('Invalid mood selection.'),
    body('journal').optional().trim().isLength({ max: 2000 }),
    body('shareWithCounsellor').optional().isBoolean(),
    body('entryDate').optional().isISO8601()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { mood, journal = '', entryDate } = req.body;
      const defaultShare = Boolean(req.user.privacySettings?.shareMoodsDefault);
      const shareWithCounsellor =
        typeof req.body.shareWithCounsellor === 'boolean'
          ? req.body.shareWithCounsellor
          : defaultShare;

      const entry = await MoodEntry.create({
        userId: req.user._id,
        mood,
        moodScore: MOOD_SCORES[mood],
        journal,
        shareWithCounsellor,
        entryDate: entryDate ? new Date(entryDate) : new Date()
      });

      return res.status(201).json({ entry });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/student/moods (includes 30-day chart points)
router.get('/moods', async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [entries, chartEntries] = await Promise.all([
      MoodEntry.find({ userId: req.user._id }).sort({ entryDate: -1 }).limit(90),
      MoodEntry.find({ userId: req.user._id, entryDate: { $gte: thirtyDaysAgo } }).sort({
        entryDate: 1
      })
    ]);

    return res.json({
      entries,
      chart30Days: chartEntries.map((e) => ({
        id: String(e._id),
        mood: e.mood,
        moodScore: e.moodScore,
        entryDate: e.entryDate
      }))
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/student/moods/:id/share
router.patch(
  '/moods/:id/share',
  [param('id').isMongoId(), body('shareWithCounsellor').isBoolean()],
  handleValidation,
  async (req, res, next) => {
    try {
      const entry = await MoodEntry.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { shareWithCounsellor: req.body.shareWithCounsellor },
        { new: true }
      );
      if (!entry) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Mood entry not found.' }
        });
      }
      return res.json({ entry });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/student/moods/:id
router.delete(
  '/moods/:id',
  [param('id').isMongoId()],
  handleValidation,
  async (req, res, next) => {
    try {
      const deleted = await MoodEntry.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id
      });
      if (!deleted) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Mood entry not found.' }
        });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/student/safety-plan
router.get('/safety-plan', async (req, res, next) => {
  try {
    /** @type {any} */
    let plan = await SafetyPlan.findOne({ userId: req.user._id }).lean();
    if (!plan) {
      plan = {
        warningSigns: [],
        copingSteps: [],
        distractionPlacesOrPeople: [],
        trustedContacts: [],
        professionalContacts: [
          {
            name: HELPLINES.mentalHealthHelplines[0].defaultName,
            relationOrRole: '24/7 National Mental Health Helpline',
            phone: HELPLINES.mentalHealthHelplines[0].number
          },
          {
            name: HELPLINES.emergencyServices.defaultName,
            relationOrRole: 'Emergency Services',
            phone: HELPLINES.emergencyServices.number
          }
        ],
        safeEnvironmentSteps: [],
        shareWithCounsellor: Boolean(req.user.privacySettings?.shareSafetyPlanWithCounsellor)
      };
    }
    return res.json({ safetyPlan: plan, helplines: HELPLINES });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/student/safety-plan
router.put(
  '/safety-plan',
  [
    body('warningSigns').optional().isArray({ max: 20 }),
    body('copingSteps').optional().isArray({ max: 20 }),
    body('distractionPlacesOrPeople').optional().isArray({ max: 20 }),
    body('trustedContacts').optional().isArray({ max: 10 }),
    body('professionalContacts').optional().isArray({ max: 10 }),
    body('safeEnvironmentSteps').optional().isArray({ max: 20 }),
    body('shareWithCounsellor').optional().isBoolean()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const cleanStrings = (arr) =>
        Array.isArray(arr)
          ? arr.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 20)
          : [];
      const cleanContacts = (arr) =>
        Array.isArray(arr)
          ? arr
              .filter((c) => c && c.name && c.phone)
              .map((c) => ({
                name: String(c.name).trim().slice(0, 100),
                relationOrRole: String(c.relationOrRole || '').trim().slice(0, 80),
                phone: String(c.phone).trim().slice(0, 30)
              }))
              .slice(0, 10)
          : [];

      const update = {
        userId: req.user._id,
        warningSigns: cleanStrings(req.body.warningSigns),
        copingSteps: cleanStrings(req.body.copingSteps),
        distractionPlacesOrPeople: cleanStrings(req.body.distractionPlacesOrPeople),
        trustedContacts: cleanContacts(req.body.trustedContacts),
        professionalContacts: cleanContacts(req.body.professionalContacts),
        safeEnvironmentSteps: cleanStrings(req.body.safeEnvironmentSteps),
        shareWithCounsellor: Boolean(req.body.shareWithCounsellor)
      };

      const safetyPlan = await SafetyPlan.findOneAndUpdate(
        { userId: req.user._id },
        update,
        { new: true, upsert: true, runValidators: true }
      );

      return res.json({ safetyPlan });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/student/privacy
router.get('/privacy', async (req, res, next) => {
  try {
    const accessLogs = await AccessLog.find({ studentId: req.user._id })
      .sort({ accessedAt: -1 })
      .limit(100);

    return res.json({
      consent: req.user.consent,
      privacySettings: req.user.privacySettings,
      accessLogs
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/student/privacy
router.patch(
  '/privacy',
  [
    body('shareMoodsDefault').optional().isBoolean(),
    body('shareAssessmentsWithCounsellor').optional().isBoolean(),
    body('shareSafetyPlanWithCounsellor').optional().isBoolean(),
    body('allowUrgentFollowUp').optional().isBoolean(),
    body('anonymousCampusPulse').optional().isBoolean()
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const keys = [
        'shareMoodsDefault',
        'shareAssessmentsWithCounsellor',
        'shareSafetyPlanWithCounsellor',
        'allowUrgentFollowUp',
        'anonymousCampusPulse'
      ];
      for (const k of keys) {
        if (typeof req.body[k] === 'boolean') {
          req.user.privacySettings[k] = req.body[k];
        }
      }
      await req.user.save();
      return res.json({ privacySettings: req.user.privacySettings });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/student/export — Full personal data export (JSON)
router.get('/export', async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [moods, assessments, appointments, urgentRequests, safetyPlan, accessLogs] =
      await Promise.all([
        MoodEntry.find({ userId }).sort({ entryDate: -1 }).lean(),
        Assessment.find({ userId }).sort({ createdAt: -1 }).lean(),
        Appointment.find({ studentId: userId }).sort({ scheduledFor: -1 }).lean(),
        UrgentRequest.find({ studentId: userId }).sort({ createdAt: -1 }).lean(),
        SafetyPlan.findOne({ userId }).lean(),
        AccessLog.find({ studentId: userId }).sort({ accessedAt: -1 }).lean()
      ]);

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      service: 'MindCare',
      profile: req.user.toSafeProfile(),
      moods,
      assessments,
      appointments,
      urgentRequests,
      safetyPlan: safetyPlan || null,
      accessLogs
    };

    res.setHeader('Content-Disposition', 'attachment; filename="mindcare-data-export.json"');
    return res.json(exportPayload);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/student/account — Permanent self-service account & data deletion
router.delete(
  '/account',
  [body('password').isString().notEmpty().withMessage('Password confirmation is required.')],
  handleValidation,
  async (req, res, next) => {
    try {
      const userWithHash = await User.findById(req.user._id).select('+passwordHash');
      const ok = await bcrypt.compare(req.body.password, userWithHash.passwordHash);
      if (!ok) {
        return res.status(400).json({
          error: { code: 'WRONG_PASSWORD', message: 'Password confirmation failed.' }
        });
      }

      const userId = req.user._id;
      await Promise.all([
        MoodEntry.deleteMany({ userId }),
        Assessment.deleteMany({ userId }),
        Appointment.deleteMany({ studentId: userId }),
        UrgentRequest.deleteMany({ studentId: userId }),
        SafetyPlan.deleteMany({ userId }),
        AccessLog.deleteMany({ studentId: userId }),
        User.deleteOne({ _id: userId })
      ]);

      return res.json({ deleted: true });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
