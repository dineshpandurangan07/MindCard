const mongoose = require('mongoose');

const MOOD_SCORES = Object.freeze({
  joyful: 7,
  calm: 6,
  okay: 5,
  tired: 4,
  anxious: 3,
  sad: 2,
  overwhelmed: 1
});

const moodEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    mood: {
      type: String,
      enum: Object.keys(MOOD_SCORES),
      required: true
    },
    moodScore: {
      type: Number,
      min: 1,
      max: 7,
      required: true
    },
    journal: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ''
    },
    shareWithCounsellor: {
      type: Boolean,
      default: false,
      index: true
    },
    entryDate: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

moodEntrySchema.index({ userId: 1, entryDate: -1 });

module.exports = mongoose.model('MoodEntry', moodEntrySchema);
module.exports.MOOD_SCORES = MOOD_SCORES;
