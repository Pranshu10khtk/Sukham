const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const TOKEN_TYPE = 'auth_session';
const TOKEN_EXPIRES_IN = '14d';

function getTokenSecret() {
  return process.env.SESSION_SECRET || 'sukham-mindful-session-secret-calm-2026';
}

/**
 * Sign a session-bound JWT token for environments (such as mobile browsers)
 * where third-party cross-site cookies may be restricted.
 */
function signAuthToken(userId) {
  if (!userId) return null;
  return jwt.sign(
    { userId: String(userId), type: TOKEN_TYPE },
    getTokenSecret(),
    { expiresIn: TOKEN_EXPIRES_IN }
  );
}

/**
 * Verify a Bearer auth token and return the decoded userId if valid.
 */
function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;

  try {
    const decoded = jwt.verify(token, getTokenSecret());
    if (!decoded || decoded.type !== TOKEN_TYPE || !mongoose.isValidObjectId(decoded.userId)) {
      return null;
    }
    return decoded.userId;
  } catch {
    return null;
  }
}

/**
 * Extract raw Bearer token from an Express request Authorization header.
 */
function extractBearerToken(req) {
  const authHeader = req?.headers?.authorization || req?.headers?.Authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

module.exports = {
  signAuthToken,
  verifyAuthToken,
  extractBearerToken,
};
