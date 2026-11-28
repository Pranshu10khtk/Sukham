const express = require('express');
const router = express.Router();
const {
  getVapidPublicKey,
  subscribe,
  getSubscriptions,
  unsubscribe,
  sendTestNotification,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getPreferences,
  updatePreferences,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

// Public route to get VAPID public key for browser subscription
router.get('/vapid-public-key', getVapidPublicKey);

// Push subscription management (Protected)
router.post('/subscribe', protect, subscribe);
router.get('/subscriptions', protect, getSubscriptions);
router.post('/unsubscribe', protect, unsubscribe);
router.post('/test', protect, sendTestNotification);

// Notification history & actions (Protected)
router.get('/', protect, getNotifications);
router.get('/unread-count', protect, getUnreadCount);
router.patch('/read-all', protect, markAllAsRead);
router.patch('/:id/read', protect, markAsRead);
router.delete('/:id', protect, deleteNotification);

// Notification preferences (Protected)
router.get('/preferences', protect, getPreferences);
router.put('/preferences', protect, updatePreferences);

module.exports = router;
