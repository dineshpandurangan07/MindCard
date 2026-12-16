const mongoose = require('mongoose');

/**
 * Privacy Access Log: records whenever a counsellor accesses shared student data.
 */
const accessLogSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    counsellorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    counsellorName: {
      type: String,
      required: true,
      trim: true
    },
    dataType: {
      type: String,
      enum: [
        'shared_moods',
        'shared_assessments',
        'shared_safety_plan',
        'urgent_request_detail',
        'student_shared_overview'
      ],
      required: true
    },
    recordCount: {
      type: Number,
      default: 0
    },
    accessedAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: false
  }
);

accessLogSchema.index({ studentId: 1, accessedAt: -1 });

module.exports = mongoose.model('AccessLog', accessLogSchema);
