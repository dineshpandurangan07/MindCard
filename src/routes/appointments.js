const express = require('express');
const { body, param } = require('express-validator');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const { ACTIVE_BOOKING_STATUSES } = require('../models/Appointment');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

function normalizeSlotDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  // Normalize seconds/ms to 0 for clean slot comparisons
  date.setSeconds(0, 0);
  return date;
}

async function hasSlotConflict({ counsellorId, studentId, slotDate, excludeAppointmentId = null }) {
  const windowMs = 44 * 60 * 1000;
  const minTime = new Date(slotDate.getTime() - windowMs);
  const maxTime = new Date(slotDate.getTime() + windowMs);

  const baseFilter = {
    status: { $in: ACTIVE_BOOKING_STATUSES },
    scheduledFor: { $gte: minTime, $lte: maxTime }
  };
  if (excludeAppointmentId) {
    baseFilter._id = { $ne: excludeAppointmentId };
  }

  const [counsellorConflict, studentConflict] = await Promise.all([
    Appointment.findOne({ ...baseFilter, counsellorId }).select('_id'),
    studentId ? Appointment.findOne({ ...baseFilter, studentId }).select('_id') : null
  ]);

  if (counsellorConflict) return 'COUNSELLOR_BUSY';
  if (studentConflict) return 'STUDENT_BUSY';
  return null;
}

// GET /api/appointments/counsellors — Public safe directory of active counsellors
router.get('/counsellors', async (req, res, next) => {
  try {
    const counsellors = await User.find({ role: 'counsellor', isActive: true })
      .select('name specialization bio modes availableHours officeLocation department')
      .sort({ name: 1 });
    return res.json({
      counsellors: counsellors.map((c) => ({
        id: String(c._id),
        name: c.name,
        specialization: c.specialization,
        bio: c.bio,
        modes: c.modes,
        availableHours: c.availableHours,
        officeLocation: c.officeLocation
      }))
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/appointments — Student or Counsellor booking history & reminders
router.get('/', authenticate, authorize('student', 'counsellor'), async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'student'
        ? { studentId: req.user._id }
        : { counsellorId: req.user._id };

    const appointments = await Appointment.find(filter)
      .sort({ scheduledFor: -1 })
      .limit(100)
      .populate('studentId', 'name email department yearOfStudy')
      .populate('counsellorId', 'name specialization officeLocation modes');

    const now = new Date();
    const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const reminders = appointments.filter(
      (a) =>
        ['approved', 'rescheduled', 'pending'].includes(a.status) &&
        a.scheduledFor >= now &&
        a.scheduledFor <= in48Hours
    );

    return res.json({ appointments, reminders });
  } catch (err) {
    return next(err);
  }
});

// POST /api/appointments — Student books an appointment (double-booking prevented)
router.post(
  '/',
  authenticate,
  authorize('student'),
  [
    body('counsellorId').isMongoId().withMessage('Valid counsellor selection is required.'),
    body('mode').isIn(['online', 'offline']).withMessage('Mode must be online or offline.'),
    body('scheduledFor').isISO8601().withMessage('Valid date and time is required.'),
    body('reason').optional().trim().isLength({ max: 500 })
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { counsellorId, mode, scheduledFor, reason = '' } = req.body;
      const slotDate = normalizeSlotDate(scheduledFor);

      if (!slotDate || slotDate.getTime() <= Date.now()) {
        return res.status(400).json({
          error: {
            code: 'INVALID_TIME',
            message: 'Please select a future date and time for your appointment.'
          }
        });
      }

      const counsellor = await User.findOne({
        _id: counsellorId,
        role: 'counsellor',
        isActive: true
      });
      if (!counsellor) {
        return res.status(404).json({
          error: { code: 'COUNSELLOR_NOT_FOUND', message: 'Selected counsellor was not found.' }
        });
      }

      if (!counsellor.modes.includes(mode)) {
        return res.status(400).json({
          error: {
            code: 'MODE_UNAVAILABLE',
            message: `This counsellor currently offers: ${counsellor.modes.join(', ')}.`
          }
        });
      }

      const conflict = await hasSlotConflict({
        counsellorId: counsellor._id,
        studentId: req.user._id,
        slotDate
      });

      if (conflict === 'COUNSELLOR_BUSY') {
        return res.status(409).json({
          error: {
            code: 'SLOT_UNAVAILABLE',
            message: 'This time slot is already booked with the counsellor. Choose another time.'
          }
        });
      }
      if (conflict === 'STUDENT_BUSY') {
        return res.status(409).json({
          error: {
            code: 'STUDENT_CONFLICT',
            message: 'You already have another active appointment around this time.'
          }
        });
      }

      const appointment = await Appointment.create({
        studentId: req.user._id,
        counsellorId: counsellor._id,
        mode,
        scheduledFor: slotDate,
        reason,
        status: 'pending'
      });

      const populated = await Appointment.findById(appointment._id)
        .populate('counsellorId', 'name specialization officeLocation modes');

      return res.status(201).json({ appointment: populated });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          error: {
            code: 'SLOT_UNAVAILABLE',
            message: 'This time slot was just booked. Please pick another slot.'
          }
        });
      }
      return next(err);
    }
  }
);

// PATCH /api/appointments/:id/cancel — Student cancels own appointment
router.patch(
  '/:id/cancel',
  authenticate,
  authorize('student'),
  [param('id').isMongoId()],
  handleValidation,
  async (req, res, next) => {
    try {
      const appointment = await Appointment.findOne({
        _id: req.params.id,
        studentId: req.user._id
      });
      if (!appointment) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Appointment not found.' }
        });
      }
      if (!ACTIVE_BOOKING_STATUSES.includes(appointment.status)) {
        return res.status(400).json({
          error: {
            code: 'CANNOT_CANCEL',
            message: 'Only pending, approved, or rescheduled appointments can be cancelled.'
          }
        });
      }

      appointment.status = 'cancelled';
      await appointment.save();
      return res.json({ appointment });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/appointments/:id/decision — Counsellor approves, rejects, reschedules, or completes
router.patch(
  '/:id/decision',
  authenticate,
  authorize('counsellor'),
  [
    param('id').isMongoId(),
    body('action').isIn(['approve', 'reject', 'reschedule', 'complete']),
    body('newScheduledFor').optional().isISO8601(),
    body('counsellorNote').optional().trim().isLength({ max: 500 })
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const appointment = await Appointment.findOne({
        _id: req.params.id,
        counsellorId: req.user._id
      });
      if (!appointment) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Appointment not found for your schedule.' }
        });
      }

      const { action, newScheduledFor, counsellorNote } = req.body;
      if (counsellorNote !== undefined) {
        appointment.counsellorNote = counsellorNote;
      }

      if (action === 'approve') {
        appointment.status = 'approved';
      } else if (action === 'reject') {
        appointment.status = 'rejected';
      } else if (action === 'complete') {
        appointment.status = 'completed';
      } else if (action === 'reschedule') {
        const slotDate = normalizeSlotDate(newScheduledFor);
        if (!slotDate || slotDate.getTime() <= Date.now()) {
          return res.status(400).json({
            error: {
              code: 'INVALID_TIME',
              message: 'A valid future date and time is required to reschedule.'
            }
          });
        }
        const conflict = await hasSlotConflict({
          counsellorId: req.user._id,
          studentId: appointment.studentId,
          slotDate,
          excludeAppointmentId: appointment._id
        });
        if (conflict) {
          return res.status(409).json({
            error: {
              code: 'SLOT_UNAVAILABLE',
              message: 'Target reschedule time conflicts with an existing booking.'
            }
          });
        }
        appointment.rescheduledFrom = appointment.scheduledFor;
        appointment.scheduledFor = slotDate;
        appointment.status = 'rescheduled';
      }

      await appointment.save();
      const populated = await Appointment.findById(appointment._id)
        .populate('studentId', 'name email department yearOfStudy')
        .populate('counsellorId', 'name specialization officeLocation modes');

      return res.json({ appointment: populated });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          error: { code: 'SLOT_UNAVAILABLE', message: 'Time slot conflict occurred.' }
        });
      }
      return next(err);
    }
  }
);

module.exports = router;
