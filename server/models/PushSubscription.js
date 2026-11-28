const mongoose = require('mongoose');

const pushSubscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    endpoint: {
      type: String,
      required: [true, 'Subscription endpoint is required'],
      trim: true,
      unique: true,
    },
    keys: {
      p256dh: {
        type: String,
        required: [true, 'p256dh key is required'],
        trim: true,
      },
      auth: {
        type: String,
        required: [true, 'auth key is required'],
        trim: true,
      },
    },
    deviceLabel: {
      type: String,
      default: 'Unknown Device',
      trim: true,
      maxlength: [80, 'Device label cannot exceed 80 characters'],
    },
    userAgent: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'User agent cannot exceed 300 characters'],
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying user devices efficiently
pushSubscriptionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('PushSubscription', pushSubscriptionSchema, 'push_subscriptions');
