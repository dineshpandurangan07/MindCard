const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['phq9', 'gad7', 'academic_pressure'],
      required: true,
      index: true
    },
    answers: {
      type: [Number],
      required: true
    },
    totalScore: {
      type: Number,
      required: true,
      min: 0
    },
    maxScore: {
      type: Number,
      required: true
    },
    severity: {
      type: String,
      required: true
    },
    item9Score: {
      type: Number,
      default: 0,
      min: 0,
      max: 3
    },
    isValidatedInstrument: {
      type: Boolean,
      required: true
    },
    sharedWithCounsellor: {
      type: Boolean,
      default: false,
      index: true
    },
    screeningDisclaimerAccepted: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

assessmentSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Assessment', assessmentSchema);
