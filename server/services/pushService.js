const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

// Ensure VAPID is configured with environment variables or safe dev defaults
let vapidConfigured = false;

function initVapid() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:support@sukham.local';

  if (publicKey && privateKey) {
    try {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      vapidConfigured = true;
      return true;
    } catch (err) {
      console.error('[PushService] Failed to initialize VAPID details:', err.message);
      vapidConfigured = false;
      return false;
    }
  } else {
    vapidConfigured = false;
    return false;
  }
}

// Initialize on module load
initVapid();

/**
 * Returns whether VAPID keys are configured
 */
function isConfigured() {
  if (!vapidConfigured) {
    return initVapid();
  }
  return true;
}

/**
 * Retrieve public VAPID key to send to frontend for subscription
 */
function getVapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY || '';
}

/**
 * Sends a web push notification payload to all active subscriptions of a user
 * @param {string|mongoose.Types.ObjectId} userId - Target user ID
 * @param {Object} payload - Notification data
 * @param {string} payload.title - Notification title
 * @param {string} payload.body - Notification message body
 * @param {string} [payload.icon] - App icon URL
 * @param {string} [payload.badge] - Badge icon URL
 * @param {string} [payload.tag] - Notification grouping tag
 * @param {Object} [payload.data] - Custom data (e.g. url, taskId, notificationId)
 * @returns {Promise<{ sentCount: number, failedCount: number, removedCount: number }>}
 */
async function sendNotificationToUser(userId, payload) {
  if (!isConfigured()) {
    console.warn('[PushService] VAPID keys not configured; skipping push notification delivery.');
    return { sentCount: 0, failedCount: 0, removedCount: 0, skipped: true };
  }

  const subscriptions = await PushSubscription.find({ user: userId });
  if (!subscriptions || subscriptions.length === 0) {
    return { sentCount: 0, failedCount: 0, removedCount: 0 };
  }

  const pushPayload = JSON.stringify({
    title: payload.title || 'Sukham Reminder',
    body: payload.body || payload.message || '',
    icon: payload.icon || '/sukham-icon.png',
    badge: payload.badge || '/favicon-32x32.png',
    tag: payload.tag || `sukham-${payload.taskId || Date.now()}`,
    data: {
      url: payload.url || (payload.taskId ? `/dashboard?task=${payload.taskId}` : '/dashboard'),
      taskId: payload.taskId || null,
      notificationId: payload.notificationId || null,
      timestamp: Date.now(),
      ...payload.data,
    },
  });

  let sentCount = 0;
  let failedCount = 0;
  let removedCount = 0;

  const results = await Promise.allSettled(
    subscriptions.map(async (sub) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.keys.p256dh,
          auth: sub.keys.auth,
        },
      };

      try {
        await webpush.sendNotification(pushSubscription, pushPayload);
        // Update lastUsedAt timestamp on successful delivery
        await PushSubscription.updateOne({ _id: sub._id }, { $set: { lastUsedAt: new Date() } });
        return { success: true, subId: sub._id };
      } catch (err) {
        // If subscription is expired or unsubscribed (404 or 410 Gone)
        if (err.statusCode === 404 || err.statusCode === 410) {
          console.log(`[PushService] Subscription expired or gone (${err.statusCode}). Removing sub ID: ${sub._id}`);
          await PushSubscription.deleteOne({ _id: sub._id });
          return { success: false, expired: true, subId: sub._id };
        }
        console.error(`[PushService] Failed to send push to device ${sub._id}:`, err.statusCode || err.message);
        return { success: false, error: err.message, subId: sub._id };
      }
    })
  );

  for (const res of results) {
    if (res.status === 'fulfilled') {
      if (res.value.success) {
        sentCount++;
      } else if (res.value.expired) {
        removedCount++;
        failedCount++;
      } else {
        failedCount++;
      }
    } else {
      failedCount++;
    }
  }

  return { sentCount, failedCount, removedCount };
}

module.exports = {
  initVapid,
  isConfigured,
  getVapidPublicKey,
  sendNotificationToUser,
};
