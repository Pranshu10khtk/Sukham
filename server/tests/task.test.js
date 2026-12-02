const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();
process.env.NODE_ENV = 'test';
delete process.env.TEST_BYPASS_AUTH;

const app = require('../app');
const Task = require('../models/Task');
const User = require('../models/User');

// Use a dedicated test database name to never clobber production/dev data
const TEST_DB_URI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/sukham_test';

const TEST_USER_EMAIL = 'task-test-owner@sukham.local';
const OTHER_USER_EMAIL = 'task-test-other@sukham.local';

describe('Sukham Backend API Automated Tests', () => {
  let dbAvailable = false;
  let authAgent;
  let testUserId;
  let otherUserId;

  before(async () => {
    try {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 1500 });
      }
      dbAvailable = true;

      // Clean test artifacts from previous runs
      await Task.deleteMany({ title: { $regex: /^\[TEST\]/ } });
      await User.deleteMany({ email: { $in: [TEST_USER_EMAIL, OTHER_USER_EMAIL] } });

      // Authenticate primary test user via the real signup/session-cookie mechanism
      authAgent = request.agent(app);
      const signupRes = await authAgent.post('/api/auth/signup').send({
        name: 'Task Test Owner',
        username: 'tasktestowner',
        email: TEST_USER_EMAIL,
        password: 'TestPassword123!',
      });

      assert.equal(signupRes.status, 201);
      assert.ok(signupRes.headers['set-cookie']);
      testUserId = new mongoose.Types.ObjectId(signupRes.body.user._id);

      // Create a second user directly for ownership/authorization isolation checks
      const otherUser = await User.create({
        name: 'Other Task User',
        username: 'othertaskuser',
        email: OTHER_USER_EMAIL,
        password: 'OtherPassword123!',
      });
      otherUserId = otherUser._id;
    } catch {
      dbAvailable = false;
    }
  });

  after(async () => {
    if (dbAvailable) {
      try {
        await Task.deleteMany({ title: { $regex: /^\[TEST\]/ } });
        await User.deleteMany({ email: { $in: [TEST_USER_EMAIL, OTHER_USER_EMAIL] } });
        await mongoose.connection.close();
      } catch {
        // cleanup ignore
      }
    }
  });

  describe('Health Endpoint', () => {
    it('GET /api/health returns HTTP 200 with database status', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'ok');
      assert.equal(typeof res.body.uptime, 'string');
      assert.equal(typeof res.body.database, 'object');
      assert.equal(res.body.database.connected, true);
    });
  });

  describe('Task Creation (POST /api/tasks)', () => {
    it('creates a valid task and returns HTTP 201', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const payload = {
        title: '[TEST] Complete morning meditation',
        description: 'Spend 10 minutes breathing deeply in stillness',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
        priority: 'high',
        category: 'Health',
      };

      const res = await authAgent.post('/api/tasks').send(payload);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.task.title, payload.title);
      assert.equal(res.body.task.priority, 'high');
      assert.equal(res.body.task.category, 'Health');
      assert.equal(res.body.task.status, 'pending');
      assert.equal(res.body.task.completedAt, null);
      assert.equal(res.body.task.user, testUserId.toString());
    });

    it('rejects a task with an empty or blank title with HTTP 400', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.post('/api/tasks').send({
        title: '   ',
        priority: 'low',
      });

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /title/i);
    });

    it('rejects a task with an invalid priority with HTTP 400', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.post('/api/tasks').send({
        title: '[TEST] Invalid Priority Task',
        priority: 'critical_urgent',
      });

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /priority/i);
    });

    it('rejects a task with an invalid category with HTTP 400', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.post('/api/tasks').send({
        title: '[TEST] Invalid Category Task',
        category: 'FinanceCrypto',
      });

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /category/i);
    });
  });

  describe('Task Retrieval & Filtering (GET /api/tasks)', () => {
    let createdTaskId;

    before(async () => {
      if (!dbAvailable) return;
      const t = await Task.create({
        title: '[TEST] Study data structures',
        description: 'Review binary search trees and heap algorithms',
        priority: 'medium',
        category: 'Study',
        status: 'pending',
        user: testUserId,
      });
      createdTaskId = t._id.toString();
    });

    it('retrieves the list of tasks', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.get('/api/tasks');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.tasks));
      assert.ok(res.body.count >= 1);
    });

    it('filters tasks by category', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.get('/api/tasks?category=Study');
      assert.equal(res.status, 200);
      assert.ok(res.body.tasks.length >= 1);
      assert.ok(res.body.tasks.every((task) => task.category === 'Study'));
    });

    it('searches tasks by title / description query', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.get('/api/tasks?search=binary%20search');
      assert.equal(res.status, 200);
      assert.ok(res.body.tasks.length >= 1);
      assert.match(res.body.tasks[0].description, /binary search/i);
    });

    it('GET /api/tasks/:id retrieves a single task by ID', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.get(`/api/tasks/${createdTaskId}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.task._id, createdTaskId);
    });

    it('GET /api/tasks/:id returns 400 for malformed ID', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.get('/api/tasks/invalid-mongo-id-123');
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('GET /api/tasks/:id returns 404 for non-existent valid ObjectId', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      const res = await authAgent.get(`/api/tasks/${nonExistentId}`);
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
    });
  });

  describe('Task Updates & Completion (PUT, PATCH, DELETE)', () => {
    let taskId;
    let otherUserTaskId;

    before(async () => {
      if (!dbAvailable) return;
      const t = await Task.create({
        title: '[TEST] Initial Task to Update',
        description: 'Original description',
        priority: 'low',
        category: 'Personal',
        status: 'pending',
        user: testUserId,
      });
      taskId = t._id.toString();

      const otherTask = await Task.create({
        title: '[TEST] Other User Private Task',
        description: 'Owned by another account',
        priority: 'medium',
        category: 'Personal',
        status: 'pending',
        user: otherUserId,
      });
      otherUserTaskId = otherTask._id.toString();
    });

    it('PUT /api/tasks/:id updates allowed fields only', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent
        .put(`/api/tasks/${taskId}`)
        .send({
          title: '[TEST] Updated Task Title',
          priority: 'high',
          description: 'Updated description',
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.task.title, '[TEST] Updated Task Title');
      assert.equal(res.body.task.priority, 'high');
      assert.equal(res.body.task.description, 'Updated description');
    });

    it('PATCH /api/tasks/:id/complete marks task as completed and sets completedAt', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent
        .patch(`/api/tasks/${taskId}/complete`)
        .send({ completed: true });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.task.status, 'completed');
      assert.ok(res.body.task.completedAt !== null);
    });

    it('PATCH /api/tasks/:id/complete can reopen a task to pending and clears completedAt', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent
        .patch(`/api/tasks/${taskId}/complete`)
        .send({ completed: false });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.task.status, 'pending');
      assert.equal(res.body.task.completedAt, null);
    });

    it('DELETE /api/tasks/:id rejects unauthenticated requests with 401', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await request(app).delete(`/api/tasks/${taskId}`);
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
      assert.ok(await Task.findById(taskId));
    });

    it('DELETE /api/tasks/:id returns 404 when task belongs to another user', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.delete(`/api/tasks/${otherUserTaskId}`);
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.ok(await Task.findById(otherUserTaskId));
    });

    it('DELETE /api/tasks/:id removes the task', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const res = await authAgent.delete(`/api/tasks/${taskId}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);

      // Verify it is gone
      const verifyRes = await authAgent.get(`/api/tasks/${taskId}`);
      assert.equal(verifyRes.status, 404);
    });

    it('DELETE /api/tasks/:id returns 404 when trying to delete already deleted task', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const createRes = await authAgent.post('/api/tasks').send({
        title: '[TEST] Task for double delete verification',
        priority: 'medium',
        category: 'Personal',
      });
      assert.equal(createRes.status, 201);
      const createdId = createRes.body.task._id;

      const firstDeleteRes = await authAgent.delete(`/api/tasks/${createdId}`);
      assert.equal(firstDeleteRes.status, 200);
      assert.equal(firstDeleteRes.body.success, true);

      const secondDeleteRes = await authAgent.delete(`/api/tasks/${createdId}`);
      assert.equal(secondDeleteRes.status, 404);
      assert.equal(secondDeleteRes.body.success, false);
    });

    it('supports Bearer token authentication when session cookies are unavailable', async (t) => {
      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
      const loginRes = await request(app).post('/api/auth/login').send({
        email: TEST_USER_EMAIL,
        password: 'TestPassword123!',
      });
      assert.equal(loginRes.status, 200);
      assert.ok(loginRes.body.token);

      // Request without cookies, carrying only Authorization Bearer token (mobile fallback)
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.authenticated, true);

      const tasksRes = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      assert.equal(tasksRes.status, 200);
      assert.equal(tasksRes.body.success, true);

      const badRes = await request(app)
        .get('/api/tasks')
        .set('Authorization', 'Bearer invalid-token');
      assert.equal(badRes.status, 401);
    });
  });
});
