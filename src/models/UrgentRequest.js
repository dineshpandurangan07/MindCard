const mongoose = require('mongoose');

const urgentRequestSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    consentGiven: {
      type: Boolean,
      required: true,
      validate: {
        validator: (v) => v === true,
        message: 'Explicit student consent is required for urgent support requests.'
      }
    },
    consentTimestamp: {
      type: Date,
      required: true,
      default: Date.now
    },
    source: {
      type: String,
      enum: ['urgent_form', 'phq9_item9', 'assistant_escalation'],
      default: 'urgent_form'
    },
    preferredContact: {
      type: String,
      enum: ['phone', 'email', 'in_person', 'campus_callback'],
      default: 'phone'
    },
    // Strictly confidential: accessible to student & counsellors only; NEVER returned to Admins.
    message: {
      type: String,
      trim: true,
      required: true,
      maxlength: 1500
    },
    status: {
      type: String,
      enum: ['open', 'acknowledged', 'in_progress', 'resolved'],
      default: 'open',
      index: true
    },
    assignedCounsellorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    acknowledgedAt: { type: Date },
    inProgressAt: { type: Date },
    resolvedAt: { type: Date },
    counsellorStatusNote: {
      type: String,
      trim: true,
      maxlength: 600,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

urgentRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('UrgentRequest', urgentRequestSchema);
