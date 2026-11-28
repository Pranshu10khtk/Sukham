const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 12 bytes recommended for GCM

/**
 * Derives a reliable 32-byte encryption key from environment variable
 * Supports 64-char hex string, base64, or any string via scrypt key derivation
 */
function getEncryptionKey() {
  const rawKey = process.env.TOTP_ENCRYPTION_KEY;

  if (rawKey) {
    // 1. If 64-char hex (32 bytes)
    if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
      return Buffer.from(rawKey, 'hex');
    }
    // 2. If exactly 32 bytes ASCII/UTF-8
    if (Buffer.byteLength(rawKey, 'utf8') === 32) {
      return Buffer.from(rawKey, 'utf8');
    }
    // 3. Otherwise derive standard 32 bytes using scrypt
    return crypto.scryptSync(rawKey, 'sukham-totp-salt-2026', 32);
  }

  // Fallback for development/testing if not configured in .env
  const fallbackSecret = process.env.SESSION_SECRET || 'sukham-default-totp-secret-key-32bytes!';
  return crypto.scryptSync(fallbackSecret, 'sukham-totp-salt-2026', 32);
}

/**
 * Encrypt plaintext using AES-256-GCM
 * @param {string} plaintext - Plaintext to encrypt
 * @returns {string} - Encrypted string in format: iv:authTag:ciphertext
 */
function encrypt(plaintext) {
  if (!plaintext) return null;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt ciphertext using AES-256-GCM
 * @param {string} encryptedString - String in format: iv:authTag:ciphertext
 * @returns {string} - Decrypted plaintext
 */
function decrypt(encryptedString) {
  if (!encryptedString) return null;

  const parts = encryptedString.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format');
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const key = getEncryptionKey();

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

module.exports = {
  encrypt,
  decrypt,
  getEncryptionKey,
};
