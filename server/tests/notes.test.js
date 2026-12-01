const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();
process.env.NODE_ENV = 'test';
process.env.TEST_BYPASS_AUTH = 'true';

const app = require('../app');
const Note = require('../models/Note');

const TEST_DB_URI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/sukham_test';
const TEST_USER_ID = new mongoose.Types.ObjectId('000000000000000000000001');
const OTHER_USER_ID = new mongoose.Types.ObjectId('000000000000000000000002');

describe('Notes API', () => {
  let dbAvailable = false;
  let noteId;
  let otherUserNoteId;

  before(async () => {
    try {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(TEST_DB_URI, { serverSelectionTimeoutMS: 1500 });
      }
      dbAvailable = true;
      await Note.deleteMany({ user: { $in: [TEST_USER_ID, OTHER_USER_ID] } });

      const note = await Note.create({
        content: '[TEST] My private thought',
        user: TEST_USER_ID,
      });
      noteId = note._id.toString();

      const otherUserNote = await Note.create({
        content: '[TEST] Another users thought',
        user: OTHER_USER_ID,
      });
      otherUserNoteId = otherUserNote._id.toString();
    } catch {
      dbAvailable = false;
    }
  });

  after(async () => {
    if (dbAvailable) {
      await Note.deleteMany({ user: { $in: [TEST_USER_ID, OTHER_USER_ID] } });
      await mongoose.connection.close();
    }
  });

  it('creates notes without task fields and returns notes owned by the authenticated user', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB is not available');

    const createResponse = await request(app)
      .post('/api/notes')
      .send({ content: '  Remember to take a quiet break.  ' });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.note.content, 'Remember to take a quiet break.');
    assert.equal(createResponse.body.note.pinned, false);
    assert.equal(createResponse.body.note.category, undefined);
    assert.equal(createResponse.body.note.user, TEST_USER_ID.toString());

    const listResponse = await request(app).get('/api/notes');
    assert.equal(listResponse.status, 200);
    assert.ok(listResponse.body.notes.some((note) => note._id === noteId));
    assert.ok(listResponse.body.notes.every((note) => note.user === TEST_USER_ID.toString()));
    assert.ok(!listResponse.body.notes.some((note) => note._id === otherUserNoteId));
  });

  it('validates note content and supports updating and pinning', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB is not available');

    const emptyResponse = await request(app).post('/api/notes').send({ content: '   ' });
    assert.equal(emptyResponse.status, 400);

    const updateResponse = await request(app)
      .put(`/api/notes/${noteId}`)
      .send({ content: 'Updated thought' });
    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.note.content, 'Updated thought');

    const pinResponse = await request(app)
      .patch(`/api/notes/${noteId}/pin`)
      .send({ pinned: true });
    assert.equal(pinResponse.status, 200);
    assert.equal(pinResponse.body.note.pinned, true);
  });

  it('does not expose or allow modifying notes owned by another user', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB is not available');

    const updateResponse = await request(app)
      .put(`/api/notes/${otherUserNoteId}`)
      .send({ content: 'Changed by someone else' });
    const deleteResponse = await request(app).delete(`/api/notes/${otherUserNoteId}`);

    assert.equal(updateResponse.status, 404);
    assert.equal(deleteResponse.status, 404);
    assert.equal((await Note.findById(otherUserNoteId)).content, '[TEST] Another users thought');
  });

  it('deletes an owned note', async (t) => {
    if (!dbAvailable) return t.skip('MongoDB is not available');

    const response = await request(app).delete(`/api/notes/${noteId}`);
    assert.equal(response.status, 200);
    assert.equal(await Note.findById(noteId), null);
  });
});
