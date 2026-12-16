const mongoose = require('mongoose');

const ACTIVE_BOOKING_STATUSES = ['pending', 'approved', 'rescheduled'];

const appointmentSchema = new mongoose.Schema(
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
    mode: {
      type: String,
      enum: ['online', 'offline'],
      required: true
    },
    scheduledFor: {
      type: Date,
      required: true,
      index: true
    },
    durationMinutes: {
      type: Number,
      default: 45,
      min: 15,
      max: 90
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'rescheduled', 'cancelled', 'completed'],
      default: 'pending',
      index: true
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    counsellorNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    rescheduledFrom: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Prevent exact slot double-booking for active bookings at the DB level
appointmentSchema.index(
  { counsellorId: 1, scheduledFor: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ACTIVE_BOOKING_STATUSES }
    }
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.ACTIVE_BOOKING_STATUSES = ACTIVE_BOOKING_STATUSES;
