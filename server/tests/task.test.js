const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();
process.env.TEST_BYPASS_AUTH = 'true';

const app = require('../app');
const Task = require('../models/Task');

// Use a dedicated test database name to never clobber production/dev data
const TEST_DB_URI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/sukham_test';

describe('Sukham Backend API Automated Tests', () => {
  let dbAvailable = false;

  before(async () => {
      try {
        if (mongoose.connection.readyState !== 1) {
          await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 1500 });
        }
        dbAvailable = true;
        // Clean test collection
        await Task.deleteMany({ title: { $regex: /^\[TEST\]/ } });
      } catch (err) {
        dbAvailable = false;
      }
    });

  after(async () => {
    if (dbAvailable) {
      try {
        await Task.deleteMany({ title: { $regex: /^\[TEST\]/ } });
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

          const res = await request(app).post('/api/tasks').send(payload);

          assert.equal(res.status, 201);
          assert.equal(res.body.success, true);
          assert.equal(res.body.task.title, payload.title);
          assert.equal(res.body.task.priority, 'high');
          assert.equal(res.body.task.category, 'Health');
          assert.equal(res.body.task.status, 'pending');
          assert.equal(res.body.task.completedAt, null);
        });

          it('rejects a task with an empty or blank title with HTTP 400', async (t) => {
            if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
            const res = await request(app).post('/api/tasks').send({
              title: '   ',
              priority: 'low',
            });

            assert.equal(res.status, 400);
            assert.equal(res.body.success, false);
            assert.match(res.body.message, /title/i);
          });

            it('rejects a task with an invalid priority with HTTP 400', async (t) => {
              if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
              const res = await request(app).post('/api/tasks').send({
                title: '[TEST] Invalid Priority Task',
                priority: 'critical_urgent',
              });

              assert.equal(res.status, 400);
              assert.equal(res.body.success, false);
              assert.match(res.body.message, /priority/i);
            });

              it('rejects a task with an invalid category with HTTP 400', async (t) => {
                if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                const res = await request(app).post('/api/tasks').send({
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
                });
                createdTaskId = t._id.toString();
              });

                it('retrieves the list of tasks', async (t) => {
                  if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                  const res = await request(app).get('/api/tasks');
                  assert.equal(res.status, 200);
                  assert.equal(res.body.success, true);
                  assert.ok(Array.isArray(res.body.tasks));
                  assert.ok(res.body.count >= 1);
                });

                  it('filters tasks by category', async (t) => {
                    if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                    const res = await request(app).get('/api/tasks?category=Study');
                    assert.equal(res.status, 200);
                    assert.ok(res.body.tasks.every((t) => t.category === 'Study'));
                  });

                    it('searches tasks by title / description query', async (t) => {
                      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                      const res = await request(app).get('/api/tasks?search=binary%20search');
                      assert.equal(res.status, 200);
                      assert.ok(res.body.tasks.length >= 1);
                      assert.match(res.body.tasks[0].description, /binary search/i);
                    });

                      it('GET /api/tasks/:id retrieves a single task by ID', async (t) => {
                        if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                        const res = await request(app).get(`/api/tasks/${createdTaskId}`);
                        assert.equal(res.status, 200);
                        assert.equal(res.body.success, true);
                        assert.equal(res.body.task._id, createdTaskId);
                      });

                        it('GET /api/tasks/:id returns 400 for malformed ID', async (t) => {
                          if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                          const res = await request(app).get('/api/tasks/invalid-mongo-id-123');
                          assert.equal(res.status, 400);
                          assert.equal(res.body.success, false);
                        });

                          it('GET /api/tasks/:id returns 404 for non-existent valid ObjectId', async (t) => {
                            if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                            const nonExistentId = new mongoose.Types.ObjectId().toString();
                            const res = await request(app).get(`/api/tasks/${nonExistentId}`);
                            assert.equal(res.status, 404);
                            assert.equal(res.body.success, false);
                          });
                        });

                        describe('Task Updates & Completion (PUT, PATCH, DELETE)', () => {
                          let taskId;

                          before(async () => {
                            if (!dbAvailable) return;
                            const t = await Task.create({
                              title: '[TEST] Initial Task to Update',
                              description: 'Original description',
                              priority: 'low',
                              category: 'Personal',
                              status: 'pending',
                            });
                            taskId = t._id.toString();
                          });

                            it('PUT /api/tasks/:id updates allowed fields only', async (t) => {
                              if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                              const res = await request(app)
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
                                const res = await request(app)
                                  .patch(`/api/tasks/${taskId}/complete`)
                                  .send({ completed: true });

                                assert.equal(res.status, 200);
                                assert.equal(res.body.success, true);
                                assert.equal(res.body.task.status, 'completed');
                                assert.ok(res.body.task.completedAt !== null);
                              });

                                it('PATCH /api/tasks/:id/complete can reopen a task to pending and clears completedAt', async (t) => {
                                  if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                                  const res = await request(app)
                                    .patch(`/api/tasks/${taskId}/complete`)
                                    .send({ completed: false });

                                  assert.equal(res.status, 200);
                                  assert.equal(res.body.success, true);
                                  assert.equal(res.body.task.status, 'pending');
                                  assert.equal(res.body.task.completedAt, null);
                                });

                                  it('DELETE /api/tasks/:id removes the task', async (t) => {
                                    if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                                    const res = await request(app).delete(`/api/tasks/${taskId}`);
                                    assert.equal(res.status, 200);
                                    assert.equal(res.body.success, true);

                                    // Verify it is gone
                                    const verifyRes = await request(app).get(`/api/tasks/${taskId}`);
                                    assert.equal(verifyRes.status, 404);
                                  });

                                    it('DELETE /api/tasks/:id returns 404 when trying to delete already deleted task', async (t) => {
                                      if (!dbAvailable) return t.skip('MongoDB is not running locally (127.0.0.1:27017)');
                                      const res = await request(app).delete(`/api/tasks/${taskId}`);
                                      assert.equal(res.status, 404);
                                      assert.equal(res.body.success, false);
                                    });
                                  });
                                });
