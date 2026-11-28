process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'sukham-test-session-secret-2026';
process.env.OTP_SERVICE_TOKEN = 'test-service-token-123';
process.env.TOTP_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const { encrypt, decrypt } = require('../utils/cryptoUtils');
const { generateRecoveryCodes, verifyAndConsumeRecoveryCode, normalizeCode } = require('../utils/recoveryCodes');
const otpService = require('../services/otpService');
const { login } = require('../controllers/authController');
const {
  getStatus,
  setup,
  verifySetup,
  cancelSetup,
  verifyLogin,
  disable,
  regenerateRecoveryCodes,
} = require('../controllers/twoFactorController');

// In-memory mock for Go OTP service during backend automated tests
let mockGoServer;
let mockGoPort;

function createMockGoServer() {
  return http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: 'ok', service: 'sukham-otp-service', version: '1.0.0' }));
    }

    // Auth check
    const token = req.headers['x-service-token'];
    if (process.env.OTP_SERVICE_TOKEN && token !== process.env.OTP_SERVICE_TOKEN) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Unauthorized service request' }));
    }

    if (req.method === 'POST' && req.url === '/setup') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        const parsed = JSON.parse(body || '{}');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(
          JSON.stringify({
            secret: 'JBSWY3DPEHPK3PXP',
            url: `otpauth://totp/Sukham:${parsed.account_name || 'test'}?secret=JBSWY3DPEHPK3PXP&issuer=Sukham`,
            qr_code_data_uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            issuer: parsed.issuer || 'Sukham',
            account_name: parsed.account_name || 'test',
          })
        );
      });
      return;
    }

    if (req.method === 'POST' && req.url === '/verify') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        const parsed = JSON.parse(body || '{}');
        const code = (parsed.code || '').trim();
        // Accepts '123456' as valid for test purposes
        const valid = code === '123456';
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ valid }));
      });
      return;
    }

    res.writeHead(404);
    res.end();
  });
}

function createMockReqRes(user, body = {}, session = {}) {
  let capturedStatus = 200;
  let capturedJson = null;

  const req = {
    user: user || null,
    body: body || {},
    session: {
      save: (cb) => cb && cb(null),
      regenerate: (cb) => cb && cb(null),
      ...session,
    },
    login: (u, cb) => cb && cb(null),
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

test('Go TOTP Two-Factor Authentication Suite', async (t) => {
  // Start mock Go server
  mockGoServer = createMockGoServer();
  await new Promise((resolve) => {
    mockGoServer.listen(0, '127.0.0.1', () => {
      mockGoPort = mockGoServer.address().port;
      process.env.OTP_SERVICE_URL = `http://127.0.0.1:${mockGoPort}`;
      resolve();
    });
  });

  t.after(() => {
    if (mockGoServer) {
      mockGoServer.close();
    }
  });

  // 1. Encryption & Decryption
  await t.test('1. AES-256-GCM encryption & decryption properly protects TOTP secrets', () => {
    const rawSecret = 'JBSWY3DPEHPK3PXP';
    const encrypted = encrypt(rawSecret);

    assert(encrypted, 'encrypted string should be truthy');
    assert.notEqual(encrypted, rawSecret, 'ciphertext must never equal plaintext');
    assert.equal(encrypted.split(':').length, 3, 'format must be iv:authTag:ciphertext');

    const decrypted = decrypt(encrypted);
    assert.equal(decrypted, rawSecret, 'decrypted text must match original secret');

    // Tampered ciphertext must fail authentication
    const tampered = encrypted.slice(0, -2) + '00';
    assert.throws(() => decrypt(tampered), 'tampered ciphertext must fail auth tag check');
  });

  // 2. Recovery Codes Generation & Verification
  await t.test('2. Recovery codes are formatted, hashed, and consumed strictly once', async () => {
    const { plaintextCodes, hashedCodes } = generateRecoveryCodes();
    assert.equal(plaintextCodes.length, 8, 'must generate exactly 8 recovery codes');
    assert.equal(hashedCodes.length, 8, 'must generate exactly 8 hashed codes');

    const firstCode = plaintextCodes[0];
    assert.match(firstCode, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'code format must be XXXX-XXXX');

    const mockUser = {
      recoveryCodes: [...hashedCodes],
      save: async () => {},
    };

    // Verify first code
    const valid1 = await verifyAndConsumeRecoveryCode(mockUser, firstCode);
    assert.equal(valid1, true, 'first valid recovery code should be accepted');
    assert.equal(mockUser.recoveryCodes[0].used, true, 'matched code should be marked used');

    // Attempt reuse
    const valid2 = await verifyAndConsumeRecoveryCode(mockUser, firstCode);
    assert.equal(valid2, false, 'same recovery code must be rejected on reuse');

    // Invalid code rejected
    const validInvalid = await verifyAndConsumeRecoveryCode(mockUser, 'WRONG-CODE');
    assert.equal(validInvalid, false, 'incorrect recovery code must be rejected');
  });

  // 3. User model 2FA attributes and safe object exclusion
  await t.test('3. User model excludes TOTP secrets and recovery hashes from toSafeObject', () => {
    const fakeId = new mongoose.Types.ObjectId('111111111111111111111111');
    const user = new User({
      _id: fakeId,
      name: 'Safe User',
      email: 'safe@sukham.local',
      password: 'password123',
      twoFactorEnabled: true,
      twoFactorEnabledAt: new Date(),
      totpSecretEncrypted: encrypt('SECRET_A'),
      totpPendingSecretEncrypted: encrypt('SECRET_B'),
      recoveryCodes: [{ codeHash: 'hash1', used: false, usedAt: null }],
    });

    const safe = user.toSafeObject();
    assert.equal(safe.twoFactorEnabled, true);
    assert.equal(safe.totpSecretEncrypted, undefined, 'must not expose totpSecretEncrypted');
    assert.equal(safe.totpPendingSecretEncrypted, undefined, 'must not expose totpPendingSecretEncrypted');
    assert.equal(safe.recoveryCodes, undefined, 'must not expose recoveryCodes');
    assert.equal(safe.password, undefined, 'must not expose password');
  });

  // 4. Go OTP Client service methods
  await t.test('4. otpService successfully communicates with Go OTP service', async () => {
    const health = await otpService.checkHealth();
    if (!health.ok) {
      console.error('Health check failed:', health);
    }
    assert.equal(health.ok, true);
    assert.equal(health.service, 'sukham-otp-service');

    const setupData = await otpService.generateSetup({ accountName: 'client@sukham.local' });
    assert.equal(setupData.secret, 'JBSWY3DPEHPK3PXP');
    assert(setupData.qrCodeDataUri.startsWith('data:image/png;base64,'));

    const verifyValid = await otpService.verifyOTP({ secret: setupData.secret, code: '123456' });
    assert.equal(verifyValid.valid, true);

    const verifyInvalid = await otpService.verifyOTP({ secret: setupData.secret, code: '999999' });
    assert.equal(verifyInvalid.valid, false);
  });

  // 5. Normal login without 2FA works and directly establishes session
  await t.test('5. User with 2FA disabled logs in normally without 2FA challenge', async () => {
    const fakeId = new mongoose.Types.ObjectId('222222222222222222222222');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('password123', salt);

    const mockUser = {
      _id: fakeId,
      name: 'Normal User',
      email: 'normal@sukham.local',
      password: hash,
      twoFactorEnabled: false,
      matchPassword: async (p) => await bcrypt.compare(p, hash),
      toSafeObject: () => ({ _id: fakeId, email: 'normal@sukham.local', twoFactorEnabled: false }),
    };

    const origFindOne = User.findOne;
    User.findOne = () => ({
      select: () => Promise.resolve(mockUser),
    });

    try {
      const { req, res, getStatus, getBody } = createMockReqRes(null, {
        email: 'normal@sukham.local',
        password: 'password123',
      });

      await login(req, res, () => {});

      assert.equal(getStatus(), 200);
      assert.equal(getBody().authenticated, true);
      assert.equal(getBody().requiresTwoFactor, undefined);
      assert.equal(req.session.userId.toString(), fakeId.toString());
    } finally {
      User.findOne = origFindOne;
    }
  });

  // 6. Login with 2FA requires challenge and does not establish full session
  await t.test('6. User with 2FA enabled receives requiresTwoFactor and temporary challenge token', async () => {
    const fakeId = new mongoose.Types.ObjectId('333333333333333333333333');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('password123', salt);

    const mockUser = {
      _id: fakeId,
      name: '2FA Protected User',
      email: 'protected@sukham.local',
      password: hash,
      twoFactorEnabled: true,
      totpSecretEncrypted: encrypt('JBSWY3DPEHPK3PXP'),
      matchPassword: async (p) => await bcrypt.compare(p, hash),
      toSafeObject: () => ({ _id: fakeId, email: 'protected@sukham.local', twoFactorEnabled: true }),
    };

    const origFindOne = User.findOne;
    User.findOne = () => ({
      select: () => Promise.resolve(mockUser),
    });

    try {
      const { req, res, getStatus, getBody } = createMockReqRes(null, {
        email: 'protected@sukham.local',
        password: 'password123',
      });

      await login(req, res, () => {});

      assert.equal(getStatus(), 200);
      assert.equal(getBody().authenticated, false);
      assert.equal(getBody().requiresTwoFactor, true);
      assert(getBody().tempToken, 'must include tempToken');
      assert.equal(req.session.userId, undefined, 'session userId must NOT be set yet');

      // Verify tempToken contains 2fa_login_challenge and userId
      const decoded = jwt.verify(getBody().tempToken, process.env.SESSION_SECRET);
      assert.equal(decoded.type, '2fa_login_challenge');
      assert.equal(decoded.userId.toString(), fakeId.toString());
    } finally {
      User.findOne = origFindOne;
    }
  });

  // 7. Verify login challenge with correct OTP
  await t.test('7. verifyLogin completes authentication with valid 6-digit OTP code', async () => {
    const fakeId = new mongoose.Types.ObjectId('444444444444444444444444');
    const mockUser = {
      _id: fakeId,
      name: 'Protected User',
      email: 'protected@sukham.local',
      twoFactorEnabled: true,
      totpSecretEncrypted: encrypt('JBSWY3DPEHPK3PXP'),
      recoveryCodes: [],
      save: async () => {},
      toSafeObject: () => ({ _id: fakeId, email: 'protected@sukham.local', twoFactorEnabled: true }),
    };

    const tempToken = jwt.sign(
      { userId: fakeId, type: '2fa_login_challenge' },
      process.env.SESSION_SECRET,
      { expiresIn: '5m' }
    );

    const origFindById = User.findById;
    User.findById = () => ({
      select: () => Promise.resolve(mockUser),
    });

    try {
      const { req, res, getStatus, getBody } = createMockReqRes(null, {
        tempToken,
        code: '123456',
      });

      await verifyLogin(req, res, () => {});

      assert.equal(getStatus(), 200);
      assert.equal(getBody().authenticated, true);
      assert.equal(getBody().success, true);
      assert.equal(req.session.userId.toString(), fakeId.toString());
    } finally {
      User.findById = origFindById;
    }
  });

  // 8. Verify login challenge with incorrect OTP rejects
  await t.test('8. verifyLogin rejects invalid 6-digit OTP code', async () => {
    const fakeId = new mongoose.Types.ObjectId('555555555555555555555555');
    const mockUser = {
      _id: fakeId,
      name: 'Protected User',
      email: 'protected@sukham.local',
      twoFactorEnabled: true,
      totpSecretEncrypted: encrypt('JBSWY3DPEHPK3PXP'),
      recoveryCodes: [],
      save: async () => {},
    };

    const tempToken = jwt.sign(
      { userId: fakeId, type: '2fa_login_challenge' },
      process.env.SESSION_SECRET,
      { expiresIn: '5m' }
    );

    const origFindById = User.findById;
    User.findById = () => ({
      select: () => Promise.resolve(mockUser),
    });

    try {
      const { req, res, getStatus, getBody } = createMockReqRes(null, {
        tempToken,
        code: '000000',
      });

      await verifyLogin(req, res, () => {});

      assert.equal(getStatus(), 400);
      assert.equal(getBody().success, false);
      assert.equal(req.session.userId, undefined);
    } finally {
      User.findById = origFindById;
    }
  });

  // 9. Full setup & activation lifecycle
  await t.test('9. Full 2FA setup flow: initiates setup, verifies code, stores encrypted secret and recovery codes', async () => {
    const fakeId = new mongoose.Types.ObjectId('666666666666666666666666');
    let pendingSecret = null;
    let activeSecret = null;
    let enabledFlag = false;
    let storedRecovery = [];

    const mockUser = {
      _id: fakeId,
      email: 'setup@sukham.local',
      twoFactorEnabled: false,
      totpPendingSecretEncrypted: null,
      totpSecretEncrypted: null,
      recoveryCodes: [],
      save: async function () {
        pendingSecret = this.totpPendingSecretEncrypted;
        activeSecret = this.totpSecretEncrypted;
        enabledFlag = this.twoFactorEnabled;
        storedRecovery = this.recoveryCodes;
        return this;
      },
      toSafeObject: () => ({ _id: fakeId, email: 'setup@sukham.local', twoFactorEnabled: true }),
    };

    const origFindById = User.findById;
    User.findById = () => ({
      select: () => Promise.resolve(mockUser),
    });

    try {
      // Step A: Initiate setup
      const { req: req1, res: res1, getStatus: getStatus1, getBody: getBody1 } = createMockReqRes({
        _id: fakeId,
        email: 'setup@sukham.local',
      });

      await setup(req1, res1, () => {});

      assert.equal(getStatus1(), 200);
      assert.equal(getBody1().secret, 'JBSWY3DPEHPK3PXP');
      assert(getBody1().qrCodeDataUri.startsWith('data:image/png;base64,'));
      assert(pendingSecret, 'pending secret must be saved');
      assert.equal(decrypt(pendingSecret), 'JBSWY3DPEHPK3PXP');

      // Step B: Verify setup
      const { req: req2, res: res2, getStatus: getStatus2, getBody: getBody2 } = createMockReqRes(
        { _id: fakeId },
        { code: '123456' }
      );

      await verifySetup(req2, res2, () => {});

      assert.equal(getStatus2(), 200);
      assert.equal(getBody2().success, true);
      assert.equal(getBody2().recoveryCodes.length, 8);
      assert.equal(enabledFlag, true);
      assert.equal(pendingSecret, null);
      assert(activeSecret, 'active secret must be stored');
      assert.equal(storedRecovery.length, 8);
    } finally {
      User.findById = origFindById;
    }
  });

  // 10. Disable 2FA securely
  await t.test('10. Disable 2FA requires correct password and code, clearing secrets and recovery codes', async () => {
    const fakeId = new mongoose.Types.ObjectId('777777777777777777777777');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('password123', salt);

    let clearedSecret = 'INITIAL';
    let clearedRecovery = ['INITIAL'];
    let clearedEnabled = true;

    const mockUser = {
      _id: fakeId,
      email: 'disable@sukham.local',
      password: hash,
      twoFactorEnabled: true,
      totpSecretEncrypted: encrypt('JBSWY3DPEHPK3PXP'),
      recoveryCodes: [{ codeHash: 'hash', used: false }],
      matchPassword: async (p) => await bcrypt.compare(p, hash),
      save: async function () {
        clearedSecret = this.totpSecretEncrypted;
        clearedRecovery = this.recoveryCodes;
        clearedEnabled = this.twoFactorEnabled;
        return this;
      },
      toSafeObject: () => ({ _id: fakeId, email: 'disable@sukham.local', twoFactorEnabled: false }),
    };

    const origFindById = User.findById;
    User.findById = () => ({
      select: () => Promise.resolve(mockUser),
    });

    try {
      // Attempt with wrong password
      const { req: reqErr, res: resErr, getStatus: getStatusErr } = createMockReqRes(
        { _id: fakeId },
        { password: 'wrongpassword', code: '123456' }
      );
      await disable(reqErr, resErr, () => {});
      assert.equal(getStatusErr(), 400);

      // Succeeded with valid password and code
      const { req: reqOk, res: resOk, getStatus: getStatusOk, getBody: getBodyOk } = createMockReqRes(
        { _id: fakeId },
        { password: 'password123', code: '123456' }
      );
      await disable(reqOk, resOk, () => {});
      assert.equal(getStatusOk(), 200);
      assert.equal(getBodyOk().success, true);
      assert.equal(clearedEnabled, false);
      assert.equal(clearedSecret, null);
      assert.equal(clearedRecovery.length, 0);
    } finally {
      User.findById = origFindById;
    }
  });
});
