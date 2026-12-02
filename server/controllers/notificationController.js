const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const PushSubscription = require('../models/PushSubscription');
const User = require('../models/User');
const pushService = require('../services/pushService');

/**
 * @desc    Get VAPID public key for frontend subscription
 * @route   GET /api/notifications/vapid-public-key
 * @access  Public
 */
exports.getVapidPublicKey = async (req, res, next) => {
  try {
    const publicKey = pushService.getVapidPublicKey();
    return res.status(200).json({
      success: true,
      publicKey,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Subscribe current device/browser to push notifications
 * @route   POST /api/notifications/subscribe
 * @access  Private
 */
exports.subscribe = async (req, res, next) => {
  try {
    const { subscription, deviceLabel } = req.body;

    if (!subscription || !subscription.endpoint || !subscription.keys || !subscription.keys.p256dh || !subscription.keys.auth) {
      return res.status(400).json({
        success: false,
        message: 'Invalid push subscription payload. Endpoint and keys (p256dh, auth) are required.',
      });
    }

    const endpoint = String(subscription.endpoint).trim();
    const p256dh = String(subscription.keys.p256dh).trim();
    const auth = String(subscription.keys.auth).trim();
    const label = deviceLabel && typeof deviceLabel === 'string' ? deviceLabel.trim().slice(0, 80) : 'Browser Device';
    const userAgent = req.headers['user-agent'] ? String(req.headers['user-agent']).slice(0, 300) : '';

    // Upsert subscription linked to authenticated user
    const subDoc = await PushSubscription.findOneAndUpdate(
      { endpoint },
      {
        $set: {
          user: req.user._id,
          endpoint,
          keys: { p256dh, auth },
          deviceLabel: label,
          userAgent,
          lastUsedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(201).json({
      success: true,
      message: 'Push subscription registered successfully',
      subscriptionId: subDoc._id,
      deviceLabel: subDoc.deviceLabel,
      subscription: {
        _id: subDoc._id,
        endpoint: subDoc.endpoint,
        deviceLabel: subDoc.deviceLabel,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user's registered devices/subscriptions
 * @route   GET /api/notifications/subscriptions
 * @access  Private
 */
exports.getSubscriptions = async (req, res, next) => {
  try {
    const subscriptions = await PushSubscription.find({ user: req.user._id })
      .select('_id deviceLabel userAgent lastUsedAt createdAt')
      .sort({ lastUsedAt: -1 });

    return res.status(200).json({
      success: true,
      count: subscriptions.length,
      subscriptions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Unsubscribe device from push notifications
 * @route   POST /api/notifications/unsubscribe
 * @access  Private
 */
exports.unsubscribe = async (req, res, next) => {
  try {
    const { endpoint, subscriptionId } = req.body;

    const query = { user: req.user._id };
    if (subscriptionId && mongoose.isValidObjectId(subscriptionId)) {
      query._id = subscriptionId;
    } else if (endpoint) {
      query.endpoint = String(endpoint).trim();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Please provide either subscriptionId or endpoint to unsubscribe',
      });
    }

    const result = await PushSubscription.deleteOne(query);

    return res.status(200).json({
      success: true,
      message: result.deletedCount > 0 ? 'Device unsubscribed successfully' : 'Subscription not found or already removed',
      deleted: result.deletedCount > 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send test push notification to user's registered devices
 * @route   POST /api/notifications/test
 * @access  Private
 */
exports.sendTestNotification = async (req, res, next) => {
  try {
    const delivery = await pushService.sendNotificationToUser(req.user._id, {
      title: 'Sukham Mindful Notification',
      body: 'Your device is peacefully connected to Sukham push reminders.',
      tag: `sukham-test-${Date.now()}`,
      url: '/dashboard',
      data: { type: 'test' },
    });

    // Also record test in-app notification
    const notification = await Notification.create({
      user: req.user._id,
      title: 'Sukham Push Verification',
      message: 'Test notification triggered successfully.',
      type: 'system',
    });

    return res.status(200).json({
      success: true,
      message: delivery.sentCount > 0 ? 'Test push notification delivered successfully.' : 'Notification created. (No active push devices answered).',
      delivery,
      notification,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get paginated notifications for current user
 * @route   GET /api/notifications
 * @access  Private
 */
exports.getNotifications = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const query = { user: req.user._id };
    if (req.query.unreadOnly === 'true') {
      query.read = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('task', 'title status priority category dueDate'),
      Notification.countDocuments(query),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ]);

    return res.status(200).json({
      success: true,
      count: notifications.length,
      total,
      unreadCount,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      notifications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get unread notification count
 * @route   GET /api/notifications/unread-count
 * @access  Private
 */
exports.getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await Notification.countDocuments({
      user: req.user._id,
      read: false,
    });

    return res.status(200).json({
      success: true,
      count: unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a single notification as read
 * @route   PATCH /api/notifications/:id/read
 * @access  Private
 */
exports.markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID',
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: { read: true, readAt: new Date() } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    return res.status(200).json({
      success: true,
      notification,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all notifications as read for current user
 * @route   PATCH /api/notifications/read-all
 * @access  Private
 */
exports.markAllAsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user._id, read: false },
      { $set: { read: true, readAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a notification
 * @route   DELETE /api/notifications/:id
 * @access  Private
 */
exports.deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID',
      });
    }

    const result = await Notification.deleteOne({
      _id: id,
      user: req.user._id,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's notification preferences
 * @route   GET /api/notifications/preferences
 * @access  Private
 */
exports.getPreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('notificationPreferences');
    return res.status(200).json({
      success: true,
      preferences: user?.notificationPreferences || {
        pushEnabled: true,
        taskReminders: true,
        dueDateReminders: true,
        quietHours: { enabled: false, start: '22:00', end: '07:00' },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user's notification preferences
 * @route   PUT /api/notifications/preferences
 * @access  Private
 */
exports.updatePreferences = async (req, res, next) => {
  try {
    const { pushEnabled, taskReminders, dueDateReminders, quietHours } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.notificationPreferences) {
      user.notificationPreferences = {
        pushEnabled: true,
        taskReminders: true,
        dueDateReminders: true,
        quietHours: { enabled: false, start: '22:00', end: '07:00' },
      };
    }

    if (typeof pushEnabled === 'boolean') {
      user.notificationPreferences.pushEnabled = pushEnabled;
    }
    if (typeof taskReminders === 'boolean') {
      user.notificationPreferences.taskReminders = taskReminders;
    }
    if (typeof dueDateReminders === 'boolean') {
      user.notificationPreferences.dueDateReminders = dueDateReminders;
    }
    if (quietHours && typeof quietHours === 'object') {
      if (typeof quietHours.enabled === 'boolean') {
        user.notificationPreferences.quietHours.enabled = quietHours.enabled;
      }
      if (typeof quietHours.start === 'string' && /^\d{2}:\d{2}$/.test(quietHours.start)) {
        user.notificationPreferences.quietHours.start = quietHours.start;
      }
      if (typeof quietHours.end === 'string' && /^\d{2}:\d{2}$/.test(quietHours.end)) {
        user.notificationPreferences.quietHours.end = quietHours.end;
      }
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated successfully',
      preferences: user.notificationPreferences,
    });
  } catch (error) {
    next(error);
  }
};
