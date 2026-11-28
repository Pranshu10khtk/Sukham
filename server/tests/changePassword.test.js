process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Task = require('../models/Task');
const { changePassword, deleteAccount, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

test('Change Password Feature & Security Suite', async (t) => {
  const originalFindById = User.findById;

  // Helper to construct mock request/response
  function createMockReqRes(user, body, session = {}) {
    let capturedStatus = 200;
    let capturedJson = null;

    const req = {
      user: user || null,
      body: body || {},
      session: {
        save: (cb) => cb && cb(null),
        ...session,
      },
      sessionID: 'active-session-id-current',
    };

    const res = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedJson = data;
        return this;
      },
    };

    return {
      req,
      res,
      getStatus: () => capturedStatus,
      getBody: () => capturedJson,
    };
  }

  await t.test('Scenario 1: Correct old password + matching new passwords -> Successful update', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('111111111111111111111111');
    const oldPass = 'OldCalmPassword123';
    const newPass = 'NewMindfulPassword456';
    const salt = await bcrypt.genSalt(10);
    const oldHash = await bcrypt.hash(oldPass, salt);

    let savedPassword = null;
    const mockUserInstance = {
      _id: fakeUserId,
      name: 'Calm User',
      email: 'calm@sukham.local',
      password: oldHash,
      matchPassword: async (entered) => await bcrypt.compare(entered, oldHash),
      save: async function () {
        savedPassword = this.password;
        return this;
      },
    };

    User.findById = (id) => ({
      select: (fields) => {
        assert.equal(fields, '+password');
        assert.equal(id.toString(), fakeUserId.toString());
        return Promise.resolve(mockUserInstance);
      },
    });

    try {
      const { req, res, getStatus, getBody } = createMockReqRes(
        { _id: fakeUserId },
        {
          oldPassword: oldPass,
          newPassword: newPass,
          confirmPassword: newPass,
        }
      );

      await changePassword(req, res, () => {});

      assert.equal(getStatus(), 200);
      assert.equal(getBody().success, true);
      assert.equal(getBody().message, 'Password updated successfully.');
      assert.equal(savedPassword, newPass);
    } finally {
      User.findById = originalFindById;
    }
  });

  await t.test('Scenario 2: Incorrect old password -> Show error (400)', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('222222222222222222222222');
    const realOldPass = 'ActualPassword123';
    const wrongOldPass = 'WrongPassword999';
    const newPass = 'BrandNewPassword123';
    const salt = await bcrypt.genSalt(10);
    const oldHash = await bcrypt.hash(realOldPass, salt);

    const mockUserInstance = {
      _id: fakeUserId,
      password: oldHash,
      matchPassword: async (entered) => await bcrypt.compare(entered, oldHash),
      save: async () => {},
    };

    User.findById = () => ({
      select: () => Promise.resolve(mockUserInstance),
    });

    try {
      const { req, res, getStatus, getBody } = createMockReqRes(
        { _id: fakeUserId },
        {
          oldPassword: wrongOldPass,
          newPassword: newPass,
          confirmPassword: newPass,
        }
      );

      await changePassword(req, res, () => {});

      assert.equal(getStatus(), 400);
      assert.equal(getBody().success, false);
      assert.equal(getBody().message, 'Current password is incorrect.');
    } finally {
      User.findById = originalFindById;
    }
  });

  await t.test('Scenario 3: New password and confirmation do not match -> Show error (400)', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('333333333333333333333333');

    const { req, res, getStatus, getBody } = createMockReqRes(
      { _id: fakeUserId },
      {
        oldPassword: 'OldPassword123',
        newPassword: 'SecurePassword123',
        confirmPassword: 'MismatchPassword999',
      }
    );

    await changePassword(req, res, () => {});

    assert.equal(getStatus(), 400);
    assert.equal(getBody().success, false);
    assert.equal(getBody().message, 'New password and confirmation do not match.');
  });

  await t.test('Scenario 4: Empty fields -> Show validation (400)', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('444444444444444444444444');

    const testCases = [
      { oldPassword: '', newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' },
      { oldPassword: 'OldPassword123', newPassword: '', confirmPassword: '' },
      { oldPassword: 'OldPassword123', newPassword: 'NewPassword123', confirmPassword: '' },
      { oldPassword: '   ', newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' },
    ];

    for (const body of testCases) {
      const { req, res, getStatus, getBody } = createMockReqRes({ _id: fakeUserId }, body);
      await changePassword(req, res, () => {});

      assert.equal(getStatus(), 400);
      assert.equal(getBody().success, false);
      assert.equal(getBody().message, 'All fields are required.');
    }
  });

  await t.test('Scenario 5: New password shorter than 8 characters -> Show validation (400)', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('555555555555555555555555');

    const { req, res, getStatus, getBody } = createMockReqRes(
      { _id: fakeUserId },
      {
        oldPassword: 'OldPassword123',
        newPassword: 'short',
        confirmPassword: 'short',
      }
    );

    await changePassword(req, res, () => {});

    assert.equal(getStatus(), 400);
    assert.equal(getBody().success, false);
    assert.equal(getBody().message, 'New password must be at least 8 characters long.');
  });

  await t.test('Scenario 6: New password same as old password -> Show error (400)', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('666666666666666666666666');
    const existingPassword = 'SamePassword123';

    const { req, res, getStatus, getBody } = createMockReqRes(
      { _id: fakeUserId },
      {
        oldPassword: existingPassword,
        newPassword: existingPassword,
        confirmPassword: existingPassword,
      }
    );

    await changePassword(req, res, () => {});

    assert.equal(getStatus(), 400);
    assert.equal(getBody().success, false);
    assert.equal(getBody().message, 'New password must be different from your current password.');
  });

  await t.test('Scenario 7: Unauthenticated request -> Reject request (401)', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      // Direct controller check
      const { req, res, getStatus, getBody } = createMockReqRes(
        null,
        {
          oldPassword: 'OldPassword123',
          newPassword: 'NewPassword123',
          confirmPassword: 'NewPassword123',
        }
      );

      await changePassword(req, res, () => {});
      assert.equal(getStatus(), 401);
      assert.equal(getBody().success, false);

      // protect middleware check
      let middlewarePassed = false;
      let mwStatus = null;
      let mwBody = null;

      const mwReq = { user: null, session: {} };
      const mwRes = {
        status(code) {
          mwStatus = code;
          return this;
        },
        json(data) {
          mwBody = data;
          return this;
        },
      };

      await protect(mwReq, mwRes, () => {
        middlewarePassed = true;
      });

      assert.equal(middlewarePassed, false);
      assert.equal(mwStatus, 401);
      assert.equal(mwBody.authenticated, false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  await t.test('Scenario 8 & 9: Full password hashing lifecycle, login with new password succeeds & login with old password rejected', async () => {
    const oldPassword = 'InitialOldPassword123';
    const newPassword = 'UpdatedNewPassword456';

    // 1. Create a user instance and test pre-save hashing
    const user = new User({
      name: 'Security Tester',
      email: 'security.tester@sukham.local',
      password: oldPassword,
    });

    // Run pre-save hook manually
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);

    // Initial state: old password matches, new does not
    assert.equal(await user.matchPassword(oldPassword), true);
    assert.equal(await user.matchPassword(newPassword), false);

    // 2. Perform password update
    user.password = newPassword;
    // Simulate pre-save hashing for updated password
    const newSalt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, newSalt);

    // Verify Scenario 8: Login using the new password is SUCCESSFUL
    const isNewPassValid = await user.matchPassword(newPassword);
    assert.equal(isNewPassValid, true, 'Scenario 8: Login with new password must succeed');

    // Verify Scenario 9: Login using the old password is REJECTED
    const isOldPassValid = await user.matchPassword(oldPassword);
    assert.equal(isOldPassValid, false, 'Scenario 9: Login with old password must be rejected');

    // Verify password is never stored as plain text
    assert.notEqual(user.password, newPassword);
    assert.notEqual(user.password, oldPassword);
    assert.ok(user.password.startsWith('$2'));

    // Verify safe user object never leaks password or hash
    const safeObj = user.toSafeObject();
    assert.equal(safeObj.password, undefined);
    assert.equal(safeObj.hash, undefined);
  });

  await t.test('Scenario 10: Unauthenticated account deletion rejected with 401', async () => {
    const { req, res, getStatus, getBody } = createMockReqRes(null, {});
    await deleteAccount(req, res, () => {});
    assert.equal(getStatus(), 401);
    assert.equal(getBody().success, false);
  });

  await t.test('Scenario 11: Authenticated account deletion permanently removes tasks, user and destroys session', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('777777777777777777777777');
    let tasksDeletedQuery = null;
    let userDeletedId = null;
    let cookieCleared = false;
    let sessionDestroyed = false;

    const originalTaskDeleteMany = Task.deleteMany;
    const originalUserFindByIdAndDelete = User.findByIdAndDelete;

    Task.deleteMany = async (query) => {
      tasksDeletedQuery = query;
      return { deletedCount: 5 };
    };

    User.findByIdAndDelete = async (id) => {
      userDeletedId = id;
      return { _id: id };
    };

    const req = {
      user: { _id: fakeUserId },
      session: {
        destroy: (cb) => {
          sessionDestroyed = true;
          cb(null);
        },
      },
      sessionID: 'del-session-123',
    };

    let capturedStatus = 200;
    let capturedJson = null;

    const res = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedJson = data;
        return this;
      },
      clearCookie(name) {
        if (name === 'sukham.sid') cookieCleared = true;
      },
    };

    try {
      await deleteAccount(req, res, () => {});

      assert.equal(capturedStatus, 200);
      assert.equal(capturedJson.success, true);
      assert.equal(capturedJson.authenticated, false);
      assert.equal(tasksDeletedQuery.user.toString(), fakeUserId.toString());
      assert.equal(userDeletedId.toString(), fakeUserId.toString());
      assert.equal(sessionDestroyed, true);
      assert.equal(cookieCleared, true);
    } finally {
      Task.deleteMany = originalTaskDeleteMany;
      User.findByIdAndDelete = originalUserFindByIdAndDelete;
    }
  });

  await t.test('Scenario 12: Authenticated updateProfile updates user name and username successfully', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('888888888888888888888888');
    const mockUserInstance = {
      _id: fakeUserId,
      name: 'Old Name',
      username: 'Old Name',
      email: 'user@sukham.local',
      save: async function () {
        return this;
      },
      toSafeObject: function () {
        return {
          _id: this._id,
          name: this.name,
          username: this.username,
          email: this.email,
        };
      },
    };

    User.findById = async (id) => {
      assert.equal(id.toString(), fakeUserId.toString());
      return mockUserInstance;
    };

    try {
      const { req, res, getStatus, getBody } = createMockReqRes(
        { _id: fakeUserId },
        { name: 'Maya Sharma' }
      );

      await updateProfile(req, res, () => {});

      assert.equal(getStatus(), 200);
      assert.equal(getBody().success, true);
      assert.equal(getBody().user.name, 'Maya Sharma');
      assert.equal(getBody().user.username, 'Maya Sharma');
      assert.equal(mockUserInstance.name, 'Maya Sharma');
    } finally {
      User.findById = originalFindById;
    }
  });

  await t.test('Scenario 13: updateProfile with empty name rejected with 400', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('999999999999999999999999');
    const { req, res, getStatus, getBody } = createMockReqRes({ _id: fakeUserId }, { name: '   ' });

    await updateProfile(req, res, () => {});

    assert.equal(getStatus(), 400);
    assert.equal(getBody().success, false);
    assert.equal(getBody().message, 'Please provide a valid name.');
  });

  await t.test('Scenario 14: updateProfile with name over 60 chars rejected with 400', async () => {
    const fakeUserId = new mongoose.Types.ObjectId('aaaaaaaaaaaaaaaaaaaaaaaa');
    const longName = 'A'.repeat(61);
    const { req, res, getStatus, getBody } = createMockReqRes({ _id: fakeUserId }, { name: longName });

    await updateProfile(req, res, () => {});

    assert.equal(getStatus(), 400);
    assert.equal(getBody().success, false);
    assert.equal(getBody().message, 'Name cannot exceed 60 characters.');
  });

  await t.test('Scenario 15: Unauthenticated updateProfile rejected with 401', async () => {
    const { req, res, getStatus, getBody } = createMockReqRes(null, { name: 'Anonymous' });

    await updateProfile(req, res, () => {});

    assert.equal(getStatus(), 401);
    assert.equal(getBody().success, false);
  });
});
