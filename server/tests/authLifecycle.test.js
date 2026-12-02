const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const User = require('../models/User');
const passport = require('../config/passport');
const { getMe, login, logout } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { signAuthToken } = require('../utils/authToken');

test('Authentication Flow & Session Lifecycle Suite', async (t) => {
  await t.test('1. Passport serializeUser stores user ID in session', (t, done) => {
    const mockUser = { _id: new mongoose.Types.ObjectId('111111111111111111111111') };
    passport.serializeUser(mockUser, (err, id) => {
      assert.ifError(err);
      assert.equal(id.toString(), mockUser._id.toString());
      done();
    });
  });

  await t.test('2. Passport deserializeUser retrieves user safely without password', async () => {
    const origFindById = User.findById;
    const fakeId = new mongoose.Types.ObjectId('222222222222222222222222');

    User.findById = (id) => ({
      select: (fields) => {
        assert.equal(fields, '-password');
        return Promise.resolve({
          _id: id,
          name: 'Calm User',
          username: 'calmuser',
          email: 'calm@sukham.local',
        });
      },
    });

    try {
      await new Promise((resolve, reject) => {
        passport.deserializeUser(fakeId, (err, user) => {
          if (err) return reject(err);
          assert.equal(user.email, 'calm@sukham.local');
          assert.equal(user.password, undefined);
          resolve();
        });
      });
    } finally {
      User.findById = origFindById;
    }
  });

  await t.test('3. /api/auth/me returns 401 when unauthenticated', async () => {
    let capturedStatus = null;
    let capturedBody = null;

    const mockReq = { session: {}, user: null };
    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    await getMe(mockReq, mockRes, () => {});
    assert.equal(capturedStatus, 401);
    assert.equal(capturedBody.authenticated, false);
    assert.equal(capturedBody.success, false);
  });

  await t.test('4. /api/auth/me returns 200 with user profile when authenticated', async () => {
    let capturedStatus = null;
    let capturedBody = null;

    const mockReq = {
      session: { userId: '123' },
      user: {
        _id: '123',
        name: 'Arjun',
        username: 'arjun',
        email: 'arjun@sukham.local',
        toSafeObject() {
          return {
            _id: this._id,
            name: this.name,
            username: this.username,
            email: this.email,
          };
        },
      },
    };

    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    await getMe(mockReq, mockRes, () => {});
    assert.equal(capturedStatus, 200);
    assert.equal(capturedBody.authenticated, true);
    assert.equal(capturedBody.user.email, 'arjun@sukham.local');
    assert.equal(capturedBody.user.password, undefined);
  });

  await t.test('5. Logout destroys session and clears cookie', async () => {
    let destroyed = false;
    let clearedCookie = null;
    let capturedBody = null;

    const mockReq = {
      session: {
        destroy(cb) {
          destroyed = true;
          cb(null);
        },
      },
      logout(cb) {
        cb(null);
      },
    };

    const mockRes = {
      clearCookie(name, opts) {
        clearedCookie = { name, opts };
      },
      status(code) {
        assert.equal(code, 200);
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    await logout(mockReq, mockRes, () => {});
    assert.equal(destroyed, true);
    assert.equal(clearedCookie.name, 'sukham.sid');
    assert.equal(capturedBody.success, true);
    assert.equal(capturedBody.authenticated, false);
  });

  await t.test('6. protect middleware allows authenticated requests', async () => {
    let nextCalled = false;
    const mockReq = {
      user: { _id: 'user123' },
    };
    const mockRes = {};

    await protect(mockReq, mockRes, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });

  await t.test('7. User.matchPassword safely returns false when password hash is missing', async () => {
    const userWithoutPassword = new User({
      name: 'Legacy User',
      username: 'legacyuser',
      email: 'legacy@sukham.local',
      password: 'password123',
    });
    userWithoutPassword.password = undefined;

    const matched = await userWithoutPassword.matchPassword('password123');
    assert.equal(matched, false);
  });

  await t.test('8. login returns 503 instead of hanging/500 when database is disconnected', async () => {
    let capturedStatus = null;
    let capturedBody = null;

    const mockReq = {
      body: { email: 'user@sukham.local', password: 'password123' },
    };
    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    // Ensure disconnected state during unit test
    if (mongoose.connection.readyState === 0) {
      await login(mockReq, mockRes, (err) => {
        assert.ifError(err);
      });
      assert.equal(capturedStatus, 503);
      assert.equal(capturedBody.success, false);
    }
  });

  await t.test('9. /api/auth/me safely returns 401 when session userId is invalid or DB disconnected', async () => {
    let capturedStatus = null;
    let capturedBody = null;

    const mockReq = {
      session: { userId: 'not-a-valid-objectid' },
      user: null,
    };
    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    await getMe(mockReq, mockRes, (err) => {
      assert.ifError(err);
    });
    assert.equal(capturedStatus, 401);
    assert.equal(capturedBody.authenticated, false);
  });

  await t.test('10. protect middleware authenticates valid Bearer token when session cookie is absent', async () => {
    const origFindById = User.findById;
    const origNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    const fakeId = new mongoose.Types.ObjectId('333333333333333333333333');
    const token = signAuthToken(fakeId);

    User.findById = (id) => ({
      select: (fields) => {
        assert.equal(fields, '-password');
        assert.equal(id.toString(), fakeId.toString());
        return Promise.resolve({
          _id: fakeId,
          name: 'Mobile User',
          email: 'mobile@sukham.local',
        });
      },
    });

    try {
      let nextCalled = false;
      const mockReq = {
        headers: { authorization: `Bearer ${token}` },
        session: {},
        user: null,
      };
      const mockRes = {
        status() {
          return this;
        },
        json() {},
      };

      await protect(mockReq, mockRes, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true);
      assert.equal(mockReq.user.email, 'mobile@sukham.local');
    } finally {
      User.findById = origFindById;
      process.env.NODE_ENV = origNodeEnv;
    }
  });

  await t.test('11. protect middleware rejects invalid Bearer token with 401', async () => {
    let capturedStatus = null;
    let capturedBody = null;
    const mockReq = {
      headers: { authorization: 'Bearer invalid.jwt.token' },
      session: {},
      user: null,
    };
    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    await protect(mockReq, mockRes, () => {});
    assert.equal(capturedStatus, 401);
    assert.equal(capturedBody.authenticated, false);
  });
});

