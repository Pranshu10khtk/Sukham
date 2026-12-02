const mongoose = require('mongoose');
const User = require('../models/User');
const { extractBearerToken, verifyAuthToken } = require('../utils/authToken');

/**
 * Protect routes - Verifies active server session or Bearer token and attaches authenticated user
 */
const protect = async (req, res, next) => {
  // If user already authenticated and restored by Passport
  if (req.user) {
    return next();
  }

  // If session has userId stored directly
  if (req.session && req.session.userId) {
    if (!mongoose.isValidObjectId(req.session.userId)) {
      return res.status(401).json({
        authenticated: false,
        success: false,
        message: 'Invalid session. Please log in again.',
      });
    }

    if (mongoose.connection.readyState !== 1 && process.env.NODE_ENV !== 'test') {
      return res.status(503).json({
        authenticated: false,
        success: false,
        message: 'Database connection is unavailable. Please ensure MongoDB is running and accessible.',
      });
    }

    try {
      const user = await User.findById(req.session.userId).select('-password');

      if (!user) {
        return res.status(401).json({
          authenticated: false,
          success: false,
          message: 'Account not found. Please log in again.',
        });
      }

      req.user = user;
      return next();
    } catch (error) {
      return res.status(500).json({
        authenticated: false,
        success: false,
        message: 'Failed to verify session.',
      });
    }
  }

  // Fallback to signed Bearer token when cross-site session cookies are blocked (e.g. mobile browsers)
  const bearerToken = extractBearerToken(req);
  if (bearerToken) {
    const tokenUserId = verifyAuthToken(bearerToken);
    if (!tokenUserId) {
      return res.status(401).json({
        authenticated: false,
        success: false,
        message: 'Invalid or expired session. Please log in again.',
      });
    }

    if (mongoose.connection.readyState !== 1 && process.env.NODE_ENV !== 'test') {
      return res.status(503).json({
        authenticated: false,
        success: false,
        message: 'Database connection is unavailable. Please ensure MongoDB is running and accessible.',
      });
    }

    try {
      const user = await User.findById(tokenUserId).select('-password');
      if (!user) {
        return res.status(401).json({
          authenticated: false,
          success: false,
          message: 'Account not found. Please log in again.',
        });
      }

      req.user = user;
      return next();
    } catch (error) {
      return res.status(500).json({
        authenticated: false,
        success: false,
        message: 'Failed to verify session.',
      });
    }
  }

  // Fallback for automated test suites if explicitly enabled
  if (process.env.NODE_ENV === 'test' && process.env.TEST_BYPASS_AUTH === 'true') {
    req.user = {
      _id: new mongoose.Types.ObjectId('000000000000000000000001'),
      name: 'Test Runner',
      username: 'Test Runner',
      email: 'test@sukham.local',
    };
    return next();
  }

  return res.status(401).json({
    authenticated: false,
    success: false,
    message: 'Access denied. Please log in to continue.',
  });
};

/**
 * Optional Auth - Attaches user if active session exists without blocking
 */
const optionalAuth = async (req, res, next) => {
  if (req.session && req.session.userId) {
    try {
      const user = await User.findById(req.session.userId).select('-password');
      req.user = user || null;
    } catch {
      req.user = null;
    }
  } else {
    req.user = null;
  }
  next();
};

module.exports = { protect, optionalAuth };
