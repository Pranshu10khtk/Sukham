const mongoose = require('mongoose');
const User = require('../models/User');

function ensureDatabaseConnected(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      authenticated: false,
      success: false,
      message: 'Database connection is unavailable. Please ensure MongoDB is running and accessible.',
    });
    return false;
  }
  return true;
}

/**
 * @desc    Register a new user with email & password
 * @route   POST /api/auth/signup, POST /api/auth/register
 * @access  Public
 */
exports.signup = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    const displayName = (username || name || '').trim();

    if (!displayName) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a username or name.',
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    // Email format validation
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (!ensureDatabaseConnected(res)) {
      return;
    }

    // Duplicate email checking
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Create user (password is securely hashed via pre-save hook)
    const user = await User.create({
      name: displayName,
      username: displayName,
      email: email.toLowerCase().trim(),
      password,
    });

    // Create secure session with Passport and express-session
    const finalizeLogin = (sessionReq) => {
      sessionReq.session.userId = user._id;

      sessionReq.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }

        return res.status(201).json({
          authenticated: true,
          success: true,
          message: 'Account created successfully',
          user: user.toSafeObject(),
        });
      });
    };

    if (req.session) {
      if (typeof req.login === 'function') {
        req.login(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          finalizeLogin(req);
        });
      } else {
        req.session.regenerate((err) => {
          if (err) {
            return next(err);
          }
          finalizeLogin(req);
        });
      }
    } else {
      return res.status(201).json({
        authenticated: true,
        success: true,
        message: 'Account created successfully',
        user: user.toSafeObject(),
      });
    }
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors).map((e) => e.message).join(', '),
      });
    }
    next(error);
  }
};

/**
 * @desc    Authenticate user with email/username & password and create session
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res, next) => {
  try {
    const { email, username, password } = req.body;
    const identifier = (email || username || '').toLowerCase().trim();

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email/username and password.',
      });
    }

    if (!ensureDatabaseConnected(res)) {
      return;
    }

    // Find user by email OR username and explicitly include password for verification
    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Verify password with bcryptjs
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Establish session with Passport & express-session
    const finalizeLogin = (sessionReq) => {
      sessionReq.session.userId = user._id;

      sessionReq.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }

        return res.status(200).json({
          authenticated: true,
          success: true,
          message: 'Logged in successfully',
          user: user.toSafeObject(),
        });
      });
    };

    if (req.session) {
      if (typeof req.login === 'function') {
        req.login(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          finalizeLogin(req);
        });
      } else {
        req.session.regenerate((err) => {
          if (err) {
            return next(err);
          }
          finalizeLogin(req);
        });
      }
    } else {
      return res.status(200).json({
        authenticated: true,
        success: true,
        message: 'Logged in successfully',
        user: user.toSafeObject(),
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Log out user, destroy server session & clear cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
exports.logout = (req, res, next) => {
  const destroySession = () => {
    if (!req.session) {
      return res.status(200).json({
        authenticated: false,
        success: true,
        message: 'Logged out successfully',
      });
    }

    req.session.destroy((err) => {
      if (err) {
        return next(err);
      }

      const isProduction = process.env.NODE_ENV === 'production';
      res.clearCookie('sukham.sid', {
        path: '/',
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'strict' : 'lax',
      });

      res.status(200).json({
        authenticated: false,
        success: true,
        message: 'Logged out successfully',
      });
    });
  };

  // If passport logout is available, call it first
  if (typeof req.logout === 'function') {
    req.logout((err) => {
      if (err) {
        return next(err);
      }
      destroySession();
    });
  } else {
    destroySession();
  }
};

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private / Session Check
 */
exports.getMe = async (req, res, next) => {
  try {
    // 1. Check Passport restored user on req.user (avoids extra DB query)
    let user = req.user;

    // 2. Check express-session userId fallback
    if (!user && req.session && req.session.userId) {
      if (mongoose.isValidObjectId(req.session.userId) && mongoose.connection.readyState === 1) {
        user = await User.findById(req.session.userId).select('-password');
      }
    }

    if (!user) {
      return res.status(401).json({
        authenticated: false,
        success: false,
        message: 'Not authenticated. Please log in.',
      });
    }

    const safeUser = typeof user.toSafeObject === 'function' ? user.toSafeObject() : user;

    res.status(200).json({
      authenticated: true,
      success: true,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
};
