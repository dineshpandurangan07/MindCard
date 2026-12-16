const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ['student', 'counsellor', 'admin'],
      default: 'student',
      index: true
    },
    department: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'General'
    },
    yearOfStudy: {
      type: String,
      trim: true,
      maxlength: 20,
      default: '1'
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: ''
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'ta', 'hi'],
      default: 'en'
    },
    // Counsellor-specific public profile metadata
    specialization: {
      type: String,
      trim: true,
      maxlength: 160,
      default: ''
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 600,
      default: ''
    },
    modes: {
      type: [String],
      enum: ['online', 'offline'],
      default: ['online', 'offline']
    },
    availableHours: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Mon–Fri, 09:00–17:00'
    },
    officeLocation: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Student Wellness Centre'
    },
    // Consent & Privacy Controls
    consent: {
      accepted: { type: Boolean, required: true, default: false },
      acceptedAt: { type: Date },
      version: { type: String, default: '1.0' }
    },
    privacySettings: {
      shareMoodsDefault: { type: Boolean, default: false },
      shareAssessmentsWithCounsellor: { type: Boolean, default: false },
      shareSafetyPlanWithCounsellor: { type: Boolean, default: false },
      allowUrgentFollowUp: { type: Boolean, default: true },
      anonymousCampusPulse: { type: Boolean, default: true }
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    resetPasswordTokenHash: {
      type: String,
      select: false
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false
    }
  },
  {
    timestamps: true
  }
);

userSchema.methods.toSafeProfile = function toSafeProfile() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: this.role,
    department: this.department,
    yearOfStudy: this.yearOfStudy,
    phone: this.phone,
    preferredLanguage: this.preferredLanguage,
    specialization: this.specialization,
    bio: this.bio,
    modes: this.modes,
    availableHours: this.availableHours,
    officeLocation: this.officeLocation,
    consent: this.consent,
    privacySettings: this.privacySettings,
    isActive: this.isActive,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('User', userSchema);
