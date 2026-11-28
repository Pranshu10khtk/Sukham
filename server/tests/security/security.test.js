process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'sukham-security-test-session-secret-2026';
process.env.OTP_SERVICE_TOKEN = 'internal-test-security-token-999';
process.env.TOTP_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../../models/User');
const { protect } = require('../../middleware/authMiddleware');
const { encrypt, decrypt } = require('../../utils/cryptoUtils');
const { generateRecoveryCodes, verifyAndConsumeRecoveryCode } = require('../../utils/recoveryCodes');

test('Comprehensive Security & Authorization Suite', async (t) => {
  // 1. Authorization Guard & Session Tampering
  await t.test('1. protect middleware denies unauthenticated requests with 401', async () => {
    let status;
    let body;
    const req = { session: {}, user: null };
    const res = {
      status(c) {
        status = c;
        return this;
      },
      json(d) {
        body = d;
        return this;
      },
    };

    await protect(req, res, () => {});
    assert.equal(status, 401);
    assert.equal(body.authenticated, false);
    assert.equal(body.success, false);
  });

  await t.test('2. protect middleware rejects forged or non-ObjectId session IDs with 401', async () => {
    let status;
    let body;
    const req = { session: { userId: 'forged-non-object-id-attacker' }, user: null };
    const res = {
      status(c) {
        status = c;
        return this;
      },
      json(d) {
        body = d;
        return this;
      },
    };

    await protect(req, res, () => {});
    assert.equal(status, 401);
    assert.equal(body.authenticated, false);
  });

  // 2. Sensitive Credential Exclusion from Safe Projections
  await t.test('3. User model toSafeObject strictly excludes password, secrets, and recovery codes', () => {
    const fakeId = new mongoose.Types.ObjectId('111111111111111111111111');
    const user = new User({
      _id: fakeId,
      name: 'Security User',
      email: 'sec@sukham.local',
      password: 'HashedPassword123!',
      twoFactorEnabled: true,
      twoFactorEnabledAt: new Date(),
      totpSecretEncrypted: encrypt('SECRET_ABCD'),
      totpPendingSecretEncrypted: encrypt('PENDING_ABCD'),
      recoveryCodes: [{ codeHash: 'hash123', used: false, usedAt: null }],
    });

    const safe = user.toSafeObject();
    assert.equal(safe._id.toString(), fakeId.toString());
    assert.equal(safe.email, 'sec@sukham.local');
    assert.equal(safe.twoFactorEnabled, true);

    // CRITICAL: Verify none of the sensitive fields leak
    assert.equal(safe.password, undefined, 'password must never leak');
    assert.equal(safe.totpSecretEncrypted, undefined, 'active TOTP secret must never leak');
    assert.equal(safe.totpPendingSecretEncrypted, undefined, 'pending TOTP secret must never leak');
    assert.equal(safe.recoveryCodes, undefined, 'recovery code hashes must never leak');
  });

  // 3. Cryptographic AES-256-GCM Protection & Tamper Resistance
  await t.test('4. AES-256-GCM encryption detects tampering and rejects compromised ciphertext', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const encrypted = encrypt(secret);

    // Tampered payload
    const parts = encrypted.split(':');
    assert.equal(parts.length, 3, 'Must be iv:authTag:ciphertext');

    const tampered = `${parts[0]}:${parts[1]}:${parts[2].slice(0, -2)}AA`;
    assert.throws(() => decrypt(tampered), 'Tampered ciphertext must fail authentication tag check');
  });

  // 4. Single-Use Recovery Code Protection Against Replay Attacks
  await t.test('5. Recovery codes enforce single-use consumption and block replay attacks', async () => {
    const { plaintextCodes, hashedCodes } = generateRecoveryCodes();
    const user = {
      recoveryCodes: [...hashedCodes],
      save: async () => {},
    };

    const targetCode = plaintextCodes[0];

    // First use: Valid
    const firstAttempt = await verifyAndConsumeRecoveryCode(user, targetCode);
    assert.equal(firstAttempt, true, 'First recovery code verification must succeed');
    assert.equal(user.recoveryCodes[0].used, true);
    assert(user.recoveryCodes[0].usedAt);

    // Replay attack: Must fail
    const replayAttempt = await verifyAndConsumeRecoveryCode(user, targetCode);
    assert.equal(replayAttempt, false, 'Replaying consumed recovery code must be rejected');

    // Random non-existent code: Must fail
    const forgedAttempt = await verifyAndConsumeRecoveryCode(user, 'AAAA-BBBB');
    assert.equal(forgedAttempt, false, 'Forged recovery code must be rejected');
  });

  // 5. Password Hashing & Bcrypt Verification
  await t.test('6. Bcrypt hashing with proper salt rounds protects passwords', async () => {
    const rawPass = 'SukhamSecurePass2026!';
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(rawPass, salt);

    assert.notEqual(rawPass, hash, 'Password must never be plaintext');
    assert(hash.startsWith('$2'), 'Must be standard bcrypt hash prefix');

    const matches = await bcrypt.compare(rawPass, hash);
    assert.equal(matches, true);

    const wrongMatches = await bcrypt.compare('WrongPassword999!', hash);
    assert.equal(wrongMatches, false);
  });
});
