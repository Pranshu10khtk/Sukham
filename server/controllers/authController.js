const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Task = require('../models/Task');
const { signAuthToken, extractBearerToken, verifyAuthToken } = require('../utils/authToken');

function ensureDatabaseConnected(res) {
  if (mongoose.connection.readyState !== 1 && process.env.NODE_ENV !== 'test') {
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
    const token = signAuthToken(user._id);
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
          token,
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
        token,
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

    // If Two-Factor Authentication is enabled, issue a temporary login challenge
    if (user.twoFactorEnabled) {
      const tempToken = jwt.sign(
        { userId: user._id, type: '2fa_login_challenge' },
        process.env.SESSION_SECRET || 'sukham-temp-2fa-secret-2026',
        { expiresIn: '5m' }
      );

      return res.status(200).json({
        authenticated: false,
        requiresTwoFactor: true,
        message: 'Two-factor authentication code required.',
        tempToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
        },
      });
    }

    // Establish session with Passport & express-session
    const token = signAuthToken(user._id);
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
          token,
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
        token,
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

      const useCrossSiteCookies = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
      res.clearCookie('sukham.sid', {
        path: '/',
        httpOnly: true,
        secure: useCrossSiteCookies,
        sameSite: useCrossSiteCookies ? 'none' : 'lax',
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

    // 3. Check signed Bearer token fallback (supports mobile browsers restricting cross-site cookies)
    if (!user) {
      const bearerToken = extractBearerToken(req);
      const tokenUserId = bearerToken ? verifyAuthToken(bearerToken) : null;
      if (tokenUserId && mongoose.connection.readyState === 1) {
        user = await User.findById(tokenUserId).select('-password');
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

/**
 * @desc    Update authenticated user's profile information (name / username)
 * @route   PUT /api/auth/profile, PUT /api/auth/me
 * @access  Private
 */
exports.updateProfile = async (req, res, next) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Please log in to continue.',
      });
    }

    const { name } = req.body;
    const trimmedName = typeof name === 'string' ? name.trim() : '';

    if (!trimmedName) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid name.',
      });
    }

    if (trimmedName.length > 60) {
      return res.status(400).json({
        success: false,
        message: 'Name cannot exceed 60 characters.',
      });
    }

    if (!ensureDatabaseConnected(res)) {
      return;
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    user.name = trimmedName;
    user.username = trimmedName;
    await user.save();

    const safeUser = user.toSafeObject();

    return res.status(200).json({
      success: true,
      message: 'Profile name updated successfully.',
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change authenticated user's password and securely invalidate other sessions
 * @route   POST /api/auth/change-password, PUT /api/auth/change-password
 * @access  Private
 */
exports.changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body;

    // 1. Ensure user is authenticated
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Please log in to continue.',
      });
    }

    // 2. Validate field presence
    if (
      !oldPassword ||
      !newPassword ||
      !confirmPassword ||
      typeof oldPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string' ||
      !oldPassword.trim() ||
      !newPassword.trim() ||
      !confirmPassword.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required.',
      });
    }

    // 3. Validate password length (minimum 8 characters)
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    // 4. Ensure new password and confirmation match
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.',
      });
    }

    // 5. Prevent using current password as new password
    if (oldPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password.',
      });
    }

    if (!ensureDatabaseConnected(res)) {
      return;
    }

    // 6. Fetch user with password selected for comparison
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
    }

    // 7. Verify current password
    const isMatch = await user.matchPassword(oldPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    // 8. Update password (pre-save hook securely hashes new password with bcrypt)
    user.password = newPassword;
    await user.save();

    // 9. Session Management: Invalidate other active sessions for this user while keeping the current session active
    if (req.session && req.sessionID && mongoose.connection.readyState === 1) {
      try {
        const sessionsCol = mongoose.connection.collection('sessions');
        const userIdStr = String(user._id);
        await sessionsCol.deleteMany({
          _id: { $ne: req.sessionID },
          session: { $regex: userIdStr },
        });
      } catch (sessErr) {
        console.error('[Sukham Session Invalidation Error]:', sessErr.message);
      }
    }

    if (req.session) {
      req.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }
        return res.status(200).json({
          success: true,
          message: 'Password updated successfully.',
        });
      });
    } else {
      return res.status(200).json({
        success: true,
        message: 'Password updated successfully.',
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Permanently delete authenticated user account and all user data
 * @route   DELETE /api/auth/delete-account, DELETE /api/auth/me
 * @access  Private
 */
exports.deleteAccount = async (req, res, next) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Please log in to continue.',
      });
    }

    if (!ensureDatabaseConnected(res)) {
      return;
    }

    const userId = req.user._id;

    // 1. Delete all tasks created by or assigned to this user
    await Task.deleteMany({ user: userId });

    // 2. Delete user account document
    await User.findByIdAndDelete(userId);

    // 3. Invalidate all sessions in MongoDB store for this user
    if (mongoose.connection.readyState === 1) {
      try {
        const sessionsCol = mongoose.connection.collection('sessions');
        await sessionsCol.deleteMany({
          session: { $regex: String(userId) },
        });
      } catch (sessErr) {
        console.error('[Sukham Account Deletion Session Invalidation Error]:', sessErr.message);
      }
    }

    // 4. Destroy current session and clear cookie
    const clearClientCookie = () => {
      const useCrossSiteCookies = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
      res.clearCookie('sukham.sid', {
        path: '/',
        httpOnly: true,
        secure: useCrossSiteCookies,
        sameSite: useCrossSiteCookies ? 'none' : 'lax',
      });
      return res.status(200).json({
        authenticated: false,
        success: true,
        message: 'Account and associated data deleted permanently.',
      });
    };

    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('[Session Destroy Error during Account Deletion]:', err.message);
        }
        clearClientCookie();
      });
    } else {
      clearClientCookie();
    }
  } catch (error) {
    next(error);
  }
};
