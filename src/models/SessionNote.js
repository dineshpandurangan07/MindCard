const mongoose = require('mongoose');

/**
 * Private session notes authored by a counsellor.
 * Author-only: strictly scoped by counsellorId (neither Admins nor other Counsellors can view).
 */
const sessionNoteSchema = new mongoose.Schema(
  {
    counsellorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000
    },
    followUpPlan: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

sessionNoteSchema.index({ counsellorId: 1, studentId: 1, createdAt: -1 });

module.exports = mongoose.model('SessionNote', sessionNoteSchema);
