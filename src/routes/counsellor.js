const express = require('express');
const { body, param } = require('express-validator');
const User = require('../models/User');
const MoodEntry = require('../models/MoodEntry');
const Assessment = require('../models/Assessment');
const SafetyPlan = require('../models/SafetyPlan');
const Appointment = require('../models/Appointment');
const UrgentRequest = require('../models/UrgentRequest');
const SessionNote = require('../models/SessionNote');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { recordAccess } = require('../services/accessLogger');

const router = express.Router();

router.use(authenticate, authorize('counsellor'));

// GET /api/counsellor/students — Students connected via appointments, urgent requests, or shared items
router.get('/students', async (req, res, next) => {
  try {
    const [apptIds, urgentIds, sharedMoodIds, sharedAssessIds] = await Promise.all([
      Appointment.distinct('studentId', { counsellorId: req.user._id }),
      UrgentRequest.distinct('studentId', {}),
      MoodEntry.distinct('userId', { shareWithCounsellor: true }),
      Assessment.distinct('userId', { sharedWithCounsellor: true })
    ]);

    const idSet = new Set(
      [...apptIds, ...urgentIds, ...sharedMoodIds, ...sharedAssessIds].map((id) => String(id))
    );

    const students = await User.find({
      _id: { $in: Array.from(idSet) },
      role: 'student',
      isActive: true
    })
      .select('name email department yearOfStudy preferredLanguage')
      .sort({ name: 1 });

    return res.json({
      students: students.map((s) => ({
        id: String(s._id),
        name: s.name,
        email: s.email,
        department: s.department,
        yearOfStudy: s.yearOfStudy
      }))
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/counsellor/students/:studentId/shared — Strictly shared data only + access logged
router.get(
  '/students/:studentId/shared',
  [param('studentId').isMongoId()],
  handleValidation,
  async (req, res, next) => {
    try {
      const student = await User.findOne({
        _id: req.params.studentId,
        role: 'student',
        isActive: true
      }).select('name email department yearOfStudy privacySettings');

      if (!student) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Student not found.' }
        });
      }

      const [sharedMoods, sharedAssessments, safetyPlanDoc] = await Promise.all([
        MoodEntry.find({ userId: student._id, shareWithCounsellor: true })
          .sort({ entryDate: -1 })
          .limit(60),
        Assessment.find({ userId: student._id, sharedWithCounsellor: true })
          .sort({ createdAt: -1 })
          .limit(30),
        SafetyPlan.findOne({ userId: student._id, shareWithCounsellor: true })
      ]);

      await Promise.all([
        recordAccess({
          studentId: student._id,
          counsellor: req.user,
          dataType: 'student_shared_overview',
          recordCount: sharedMoods.length + sharedAssessments.length + (safetyPlanDoc ? 1 : 0)
        }),
        sharedMoods.length > 0
          ? recordAccess({
              studentId: student._id,
              counsellor: req.user,
              dataType: 'shared_moods',
              recordCount: sharedMoods.length
            })
          : Promise.resolve(),
        sharedAssessments.length > 0
          ? recordAccess({
              studentId: student._id,
              counsellor: req.user,
              dataType: 'shared_assessments',
              recordCount: sharedAssessments.length
            })
          : Promise.resolve(),
        safetyPlanDoc
          ? recordAccess({
              studentId: student._id,
              counsellor: req.user,
              dataType: 'shared_safety_plan',
              recordCount: 1
            })
          : Promise.resolve()
      ]);

      return res.json({
        student: {
          id: String(student._id),
          name: student.name,
          email: student.email,
          department: student.department,
          yearOfStudy: student.yearOfStudy
        },
        sharedMoods,
        sharedAssessments,
        sharedSafetyPlan: safetyPlanDoc || null
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Private Session Notes — Author only!
router.get('/notes', async (req, res, next) => {
  try {
    const filter = { counsellorId: req.user._id };
    if (req.query.studentId) {
      filter.studentId = req.query.studentId;
    }

    const notes = await SessionNote.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('studentId', 'name department yearOfStudy');

    return res.json({ notes });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/notes',
  [
    body('studentId').isMongoId().withMessage('Valid student is required.'),
    body('appointmentId').optional({ values: 'falsy' }).isMongoId(),
    body('note').trim().isLength({ min: 2, max: 4000 }).withMessage('Session note text is required.'),
    body('followUpPlan').optional().trim().isLength({ max: 1000 })
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const student = await User.findOne({ _id: req.body.studentId, role: 'student' }).select('_id');
      if (!student) {
        return res.status(404).json({
          error: { code: 'STUDENT_NOT_FOUND', message: 'Student not found.' }
        });
      }

      const note = await SessionNote.create({
        counsellorId: req.user._id,
        studentId: student._id,
        appointmentId: req.body.appointmentId || null,
        note: req.body.note,
        followUpPlan: req.body.followUpPlan || ''
      });

      const populated = await SessionNote.findById(note._id).populate(
        'studentId',
        'name department yearOfStudy'
      );

      return res.status(201).json({ note: populated });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/notes/:id',
  [
    param('id').isMongoId(),
    body('note').optional().trim().isLength({ min: 2, max: 4000 }),
    body('followUpPlan').optional().trim().isLength({ max: 1000 })
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const update = {};
      if (req.body.note !== undefined) update.note = req.body.note;
      if (req.body.followUpPlan !== undefined) update.followUpPlan = req.body.followUpPlan;

      const note = await SessionNote.findOneAndUpdate(
        { _id: req.params.id, counsellorId: req.user._id },
        update,
        { new: true, runValidators: true }
      ).populate('studentId', 'name department yearOfStudy');

      if (!note) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Session note not found or not owned by you.' }
        });
      }

      return res.json({ note });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/notes/:id',
  [param('id').isMongoId()],
  handleValidation,
  async (req, res, next) => {
    try {
      const deleted = await SessionNote.findOneAndDelete({
        _id: req.params.id,
        counsellorId: req.user._id
      });
      if (!deleted) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Session note not found or not owned by you.' }
        });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
