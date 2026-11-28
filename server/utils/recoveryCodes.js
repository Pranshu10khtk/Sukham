const crypto = require('crypto');

const CODE_COUNT = 8;
const PEPPER = process.env.SESSION_SECRET || 'sukham-recovery-pepper';

/**
 * Normalizes user-submitted recovery code by removing hyphens and whitespace and uppercasing
 */
function normalizeCode(code) {
  return (code || '').replace(/[\s-]/g, '').toUpperCase();
}

/**
 * Computes a secure hash of the normalized recovery code
 */
function hashCode(normalizedCode) {
  return crypto
    .createHmac('sha256', PEPPER)
    .update(normalizedCode)
    .digest('hex');
}

/**
 * Generates formatted recovery codes for display and their hashed versions for storage
 * Format: XXXX-XXXX (e.g. 7K2M-9P4W)
 * @returns {{ plaintextCodes: string[], hashedCodes: Array<{ codeHash: string, used: boolean, usedAt: Date|null }> }}
 */
function generateRecoveryCodes() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excludes ambiguous 0, 1, I, O
  const plaintextCodes = [];
  const hashedCodes = [];

  for (let i = 0; i < CODE_COUNT; i++) {
    let raw = '';
    const bytes = crypto.randomBytes(8);
    for (let b = 0; b < 8; b++) {
      raw += chars[bytes[b] % chars.length];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plaintextCodes.push(formatted);

    hashedCodes.push({
      codeHash: hashCode(raw),
      used: false,
      usedAt: null,
    });
  }

  return { plaintextCodes, hashedCodes };
}

/**
 * Verifies a submitted recovery code against user's stored recovery codes.
 * If matched and unused, marks it as used and saves the user.
 * @param {Object} user - Mongoose user document
 * @param {string} submittedCode - The code entered by user
 * @returns {Promise<boolean>} - True if valid and consumed, false otherwise
 */
async function verifyAndConsumeRecoveryCode(user, submittedCode) {
  if (!user || !user.recoveryCodes || !user.recoveryCodes.length) {
    return false;
  }

  const normalized = normalizeCode(submittedCode);
  if (!normalized || normalized.length < 6) {
    return false;
  }

  const hash = hashCode(normalized);

  const matched = user.recoveryCodes.find(
    (item) => !item.used && item.codeHash === hash
  );

  if (!matched) {
    return false;
  }

  matched.used = true;
  matched.usedAt = new Date();
  await user.save();

  return true;
}

module.exports = {
  generateRecoveryCodes,
  verifyAndConsumeRecoveryCode,
  normalizeCode,
};
