const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 6000
    },
    category: {
      type: String,
      enum: ['stress', 'sleep', 'anxiety', 'study', 'relationships', 'crisis', 'mindfulness'],
      required: true,
      index: true
    },
    language: {
      type: String,
      enum: ['en', 'ta', 'hi', 'all'],
      default: 'en'
    },
    readTimeMinutes: {
      type: Number,
      default: 4,
      min: 1,
      max: 60
    },
    externalUrl: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ''
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Resource', resourceSchema);
