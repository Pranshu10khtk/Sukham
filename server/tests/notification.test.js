const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Ensure test environment and real session authentication
process.env.NODE_ENV = 'test';
delete process.env.TEST_BYPASS_AUTH;

const app = require('../app');
const PushSubscription = require('../models/PushSubscription');
const Notification = require('../models/Notification');
const Task = require('../models/Task');
const User = require('../models/User');
const { processDueReminders, isQuietHours } = require('../services/reminderScheduler');

const TEST_DB_URI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/sukham_test';
const TEST_USER_EMAIL = 'notif-test@sukham.local';

describe('Sukham Web Push & Notification Automated Tests', () => {
  let dbAvailable = false;
  let authAgent;
  let testUserId;

  before(async () => {
    try {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 1500 });
      }
      dbAvailable = true;

      // Clean any prior test artifacts
      await Task.deleteMany({ title: { $regex: /^\[TEST-NOTIF\]/ } });
      await PushSubscription.deleteMany({
        endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/test-endpoint-sukham-unit-1',
      });
      await User.deleteMany({ email: TEST_USER_EMAIL });

      // Authenticate test user via real signup/session-cookie mechanism
      authAgent = request.agent(app);
      const signupRes = await authAgent.post('/api/auth/signup').send({
        name: 'Test Runner',
        username: 'notiftestrunner',
        email: TEST_USER_EMAIL,
        password: 'NotifTestPassword123!',
      });

      assert.equal(signupRes.status, 201);
      assert.ok(signupRes.headers['set-cookie']);
      testUserId = new mongoose.Types.ObjectId(signupRes.body.user._id);

      await Notification.deleteMany({ user: testUserId });
    } catch {
      dbAvailable = false;
    }
  });

  after(async () => {
    if (dbAvailable) {
      try {
        if (testUserId) {
          await Notification.deleteMany({ user: testUserId });
          await PushSubscription.deleteMany({ user: testUserId });
        }
        await Task.deleteMany({ title: { $regex: /^\[TEST-NOTIF\]/ } });
        await User.deleteMany({ email: TEST_USER_EMAIL });
        await mongoose.connection.close();
      } catch {
        // cleanup ignore
      }
    }
  });

  describe('VAPID Public Key Endpoint', () => {
    it('GET /api/notifications/vapid-public-key returns HTTP 200 with public key and never exposes private key', async () => {
      const res = await request(app).get('/api/notifications/vapid-public-key');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(typeof res.body.publicKey, 'string');
      assert.ok(res.body.publicKey.length > 20);
      assert.equal(res.body.privateKey, undefined);
    });
  });

  describe('Push Subscription Management', () => {
    it('POST /api/notifications/subscribe rejects unauthenticated requests with 401', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await request(app)
        .post('/api/notifications/subscribe')
        .send({ subscription: { endpoint: 'https://example.com/push' } });
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it('POST /api/notifications/subscribe rejects invalid subscription payloads with 400', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await authAgent
        .post('/api/notifications/subscribe')
        .send({ subscription: { endpoint: 'not-a-valid-keys-object' } });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('POST /api/notifications/subscribe registers a valid subscription with 201', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const mockSub = {
        endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/test-endpoint-sukham-unit-1',
        keys: {
          p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QT9AcPP3Y7yA5ws6A3CESQUA8bSC0oqaVAyTQnVC1LVI5dQI=',
          auth: 'tBHItJI5svbpez7KI4CCXg==',
        },
      };

      const res = await authAgent
        .post('/api/notifications/subscribe')
        .send({ subscription: mockSub, deviceLabel: 'Test Chrome Desktop' });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.subscription.endpoint, mockSub.endpoint);
      assert.equal(res.body.subscription.deviceLabel, 'Test Chrome Desktop');

      // Verify saved in DB and associated with authenticated user
      const saved = await PushSubscription.findOne({ endpoint: mockSub.endpoint });
      assert.ok(saved);
      assert.equal(saved.user.toString(), testUserId.toString());
    });

    it('GET /api/notifications/subscriptions returns active device subscriptions for user', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await authAgent.get('/api/notifications/subscriptions');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.subscriptions));
      assert.ok(res.body.subscriptions.length >= 1);
    });

    it('POST /api/notifications/unsubscribe deletes subscription by endpoint with 200', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const endpoint = 'https://updates.push.services.mozilla.com/wpush/v2/test-endpoint-sukham-unit-1';
      const res = await authAgent
        .post('/api/notifications/unsubscribe')
        .send({ endpoint });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);

      // Verify removed from DB
      const found = await PushSubscription.findOne({ endpoint });
      assert.equal(found, null);
    });
  });

  describe('Notification History & Actions', () => {
    let createdNotificationId;

    before(async () => {
      if (dbAvailable) {
        const notif = await Notification.create({
          user: testUserId,
          title: 'Mindful Moment',
          message: 'Time to drink some warm water and take a pause.',
          type: 'system',
          read: false,
        });
        createdNotificationId = notif._id.toString();
      }
    });

    it('GET /api/notifications returns user notification list', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await authAgent.get('/api/notifications');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.notifications));
      assert.ok(res.body.notifications.some((n) => n._id === createdNotificationId));
    });

    it('GET /api/notifications/unread-count returns correct count', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await authAgent.get('/api/notifications/unread-count');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(typeof res.body.count === 'number');
      assert.ok(res.body.count >= 1);
    });

    it('PATCH /api/notifications/:id/read marks notification as read', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await authAgent.patch(`/api/notifications/${createdNotificationId}/read`);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.notification.read, true);
      assert.ok(res.body.notification.readAt);
    });

    it('PATCH /api/notifications/read-all marks all unread notifications as read', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      await Notification.create({
        user: testUserId,
        title: 'Another Pause',
        message: 'Stretch gently.',
        type: 'reminder',
        read: false,
      });

      const res = await authAgent.patch('/api/notifications/read-all');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);

      const unread = await Notification.countDocuments({ user: testUserId, read: false });
      assert.equal(unread, 0);
    });

    it('DELETE /api/notifications/:id deletes a notification successfully', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await authAgent.delete(`/api/notifications/${createdNotificationId}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);

      const found = await Notification.findById(createdNotificationId);
      assert.equal(found, null);
    });
  });

  describe('Notification Preferences', () => {
    it('GET /api/notifications/preferences returns current user settings', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const res = await authAgent.get('/api/notifications/preferences');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(typeof res.body.preferences, 'object');
      assert.equal(typeof res.body.preferences.pushEnabled, 'boolean');
    });

    it('PUT /api/notifications/preferences updates quiet hours and toggles', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');
      const updates = {
        taskReminders: false,
        quietHours: {
          enabled: true,
          start: '23:00',
          end: '08:00',
        },
      };

      const res = await authAgent.put('/api/notifications/preferences').send(updates);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.preferences.taskReminders, false);
      assert.equal(res.body.preferences.quietHours.enabled, true);
      assert.equal(res.body.preferences.quietHours.start, '23:00');
    });
  });

  describe('Automated Task Reminder Scheduler Logic', () => {
    it('isQuietHours helper correctly detects quiet hour spans crossing midnight', () => {
      const quietConfig = { enabled: true, start: '22:00', end: '06:00' };

      // At 23:30 (should be quiet)
      const lateNight = new Date();
      lateNight.setHours(23, 30, 0, 0);
      assert.equal(isQuietHours(quietConfig, lateNight), true);

      // At 03:00 (should be quiet)
      const earlyMorning = new Date();
      earlyMorning.setHours(3, 0, 0, 0);
      assert.equal(isQuietHours(quietConfig, earlyMorning), true);

      // At 14:00 (should NOT be quiet)
      const afternoon = new Date();
      afternoon.setHours(14, 0, 0, 0);
      assert.equal(isQuietHours(quietConfig, afternoon), false);
    });

    it('processDueReminders atomically locks due tasks and ignores completed tasks', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB not available');

      // Create a due task
      const pastTime = new Date(Date.now() - 60000); // 1 minute ago
      const dueTask = await Task.create({
        title: '[TEST-NOTIF] Meditate quietly',
        user: testUserId,
        category: 'Health',
        status: 'pending',
        reminderAt: pastTime,
        reminderSent: false,
      });

      // Create an already completed task with past reminder (must NOT be triggered)
      const completedTask = await Task.create({
        title: '[TEST-NOTIF] Finished reflection',
        user: testUserId,
        category: 'Personal',
        status: 'completed',
        reminderAt: pastTime,
        reminderSent: false,
      });

      // Reset user preferences so quiet hours do not mute
      await User.findByIdAndUpdate(testUserId, {
        notificationPreferences: {
          pushEnabled: true,
          taskReminders: true,
          quietHours: { enabled: false },
        },
      });

      // Execute reminder processor
      const { processedCount } = await processDueReminders();
      assert.ok(processedCount >= 1);

      // Verify due task is now locked with reminderSent: true
      const updatedDue = await Task.findById(dueTask._id);
      assert.equal(updatedDue.reminderSent, true);
      assert.ok(updatedDue.reminderSentAt);

      // Verify completed task was NOT processed
      const updatedCompleted = await Task.findById(completedTask._id);
      assert.equal(updatedCompleted.reminderSent, false);

      // Verify in-app notification was generated for the task
      const generatedNotif = await Notification.findOne({
        task: dueTask._id,
        user: testUserId,
      });
      assert.ok(generatedNotif);
      assert.ok(generatedNotif.title.includes('Meditate quietly'));

      // Verify atomic locking prevents duplicate processing on subsequent run
      const secondRun = await processDueReminders();
      assert.equal(secondRun.processedCount, 0);
      const notifCount = await Notification.countDocuments({
        task: dueTask._id,
        user: testUserId,
      });
      assert.equal(notifCount, 1);
    });
  });
});
