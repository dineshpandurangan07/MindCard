const mongoose = require('mongoose');

const contactItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100, required: true },
    relationOrRole: { type: String, trim: true, maxlength: 80, default: '' },
    phone: { type: String, trim: true, maxlength: 30, required: true }
  },
  { _id: false }
);

const safetyPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    warningSigns: {
      type: [String],
      default: []
    },
    copingSteps: {
      type: [String],
      default: []
    },
    distractionPlacesOrPeople: {
      type: [String],
      default: []
    },
    trustedContacts: {
      type: [contactItemSchema],
      default: []
    },
    professionalContacts: {
      type: [contactItemSchema],
      default: []
    },
    safeEnvironmentSteps: {
      type: [String],
      default: []
    },
    shareWithCounsellor: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('SafetyPlan', safetyPlanSchema);
