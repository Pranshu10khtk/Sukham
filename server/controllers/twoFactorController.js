const jwt = require('jsonwebtoken');
const User = require('../models/User');
const otpService = require('../services/otpService');
const { encrypt, decrypt } = require('../utils/cryptoUtils');
const { generateRecoveryCodes, verifyAndConsumeRecoveryCode } = require('../utils/recoveryCodes');
const { signAuthToken } = require('../utils/authToken');

const JWT_SECRET = process.env.SESSION_SECRET || 'sukham-temp-2fa-secret-2026';

/**
 * @desc    Get 2FA status for authenticated user
 * @route   GET /api/security/totp/status, GET /api/auth/2fa/status
 * @access  Private
 */
exports.getStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+totpPendingSecretEncrypted +recoveryCodes');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const remainingRecoveryCodes = (user.recoveryCodes || []).filter((c) => !c.used).length;

    return res.status(200).json({
      success: true,
      enabled: Boolean(user.twoFactorEnabled),
      enabledAt: user.twoFactorEnabledAt || null,
      hasPendingSetup: Boolean(user.totpPendingSecretEncrypted),
      remainingRecoveryCodes,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Initiate TOTP 2FA setup by requesting secret & QR code from Go OTP service
 * @route   POST /api/security/totp/setup, POST /api/auth/2fa/setup
 * @access  Private
 */
exports.setup = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+totpSecretEncrypted +totpPendingSecretEncrypted');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Call Go OTP service to generate secret and QR code
    const setupData = await otpService.generateSetup({
      accountName: user.email,
      issuer: 'Sukham',
    });

    // Encrypt the secret using AES-256-GCM before saving into MongoDB
    const encryptedSecret = encrypt(setupData.secret);

    user.totpPendingSecretEncrypted = encryptedSecret;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'TOTP setup initiated. Scan the QR code with your authenticator app.',
      qrCodeDataUri: setupData.qrCodeDataUri,
      secret: setupData.secret, // Manual setup key
      url: setupData.url,
      issuer: setupData.issuer,
      accountName: setupData.accountName,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify initial TOTP code to confirm and activate 2FA
 * @route   POST /api/security/totp/verify-setup, POST /api/auth/2fa/verify-setup
 * @access  Private
 */
exports.verifySetup = async (req, res, next) => {
  try {
    const { code } = req.body;
    const trimmedCode = (code || '').trim();

    if (!trimmedCode) {
      return res.status(400).json({
        success: false,
        message: 'Please provide the 6-digit verification code from your authenticator app.',
      });
    }

    const user = await User.findById(req.user._id).select('+totpPendingSecretEncrypted +recoveryCodes');
    if (!user || !user.totpPendingSecretEncrypted) {
      return res.status(400).json({
        success: false,
        message: 'No pending two-factor setup found. Please start setup again.',
      });
    }

    // Decrypt pending secret
    let secret;
    try {
      secret = decrypt(user.totpPendingSecretEncrypted);
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Failed to decrypt pending TOTP secret. Please try setup again.',
      });
    }

    // Call Go OTP service to verify code
    const verifyResult = await otpService.verifyOTP({
      secret,
      code: trimmedCode,
    });

    if (!verifyResult.valid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid code. Please ensure your authenticator clock is synced and enter the 6-digit code again.',
      });
    }

    // Activation: move pending secret to active secret
    user.totpSecretEncrypted = user.totpPendingSecretEncrypted;
    user.totpPendingSecretEncrypted = null;
    user.twoFactorEnabled = true;
    user.twoFactorEnabledAt = new Date();

    // Generate recovery codes
    const { plaintextCodes, hashedCodes } = generateRecoveryCodes();
    user.recoveryCodes = hashedCodes;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Two-factor authentication has been enabled successfully.',
      recoveryCodes: plaintextCodes,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel pending 2FA setup
 * @route   POST /api/security/totp/cancel-setup, POST /api/auth/2fa/cancel-setup
 * @access  Private
 */
exports.cancelSetup = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+totpPendingSecretEncrypted');
    if (user) {
      user.totpPendingSecretEncrypted = null;
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Two-factor setup has been cancelled.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify 2FA TOTP code or recovery code during login challenge
 * @route   POST /api/security/totp/verify-login, POST /api/auth/2fa/verify-login
 * @access  Public (Guarded by temporary challenge token)
 */
exports.verifyLogin = async (req, res, next) => {
  try {
    const { tempToken, code } = req.body;
    const trimmedCode = (code || '').trim();

    if (!tempToken) {
      return res.status(400).json({
        success: false,
        message: 'Login challenge token is missing or expired. Please sign in again.',
      });
    }

    if (!trimmedCode) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your 6-digit authenticator code or recovery code.',
      });
    }

    // Verify tempToken
    let decoded;
    try {
      decoded = jwt.verify(tempToken, JWT_SECRET);
      if (decoded.type !== '2fa_login_challenge' || !decoded.userId) {
        throw new Error('Invalid token payload');
      }
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Your login verification session has expired. Please sign in again.',
      });
    }

    // Retrieve user with secrets
    const user = await User.findById(decoded.userId).select('+totpSecretEncrypted +recoveryCodes');
    if (!user || !user.twoFactorEnabled || !user.totpSecretEncrypted) {
      return res.status(400).json({
        success: false,
        message: 'Two-factor authentication is not configured for this account.',
      });
    }

    let isVerified = false;
    let usedRecoveryCode = false;
    let otpServiceError = null;

    // 1. If 6-digit numeric, try TOTP via Go service
    if (/^\d{6}$/.test(trimmedCode)) {
      try {
        const secret = decrypt(user.totpSecretEncrypted);
        const result = await otpService.verifyOTP({ secret, code: trimmedCode });
        if (result.valid) {
          isVerified = true;
        }
      } catch (err) {
        console.error('[2FA Verify Error]:', err.message);
        otpServiceError = err.message;
      }
    }

    // 2. If not verified via TOTP, check recovery codes
    if (!isVerified) {
      const recoveryValid = await verifyAndConsumeRecoveryCode(user, trimmedCode);
      if (recoveryValid) {
        isVerified = true;
        usedRecoveryCode = true;
      }
    }

    if (!isVerified) {
      if (otpServiceError) {
        return res.status(503).json({
          success: false,
          message:
            otpServiceError.includes('timed out') || otpServiceError.includes('unreachable')
              ? 'The Two-Factor OTP service is waking up or unreachable. Please wait a moment and try again, or use a backup recovery code.'
              : `Authentication error: ${otpServiceError}`,
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Invalid code. Please check your authenticator code or recovery code and try again.',
      });
    }

    // Establish normal full authenticated session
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
          message: usedRecoveryCode
            ? 'Logged in successfully using recovery code.'
            : 'Two-factor authentication verified successfully.',
          usedRecoveryCode,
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
          if (err) return next(err);
          finalizeLogin(req);
        });
      }
    } else {
      return res.status(200).json({
        authenticated: true,
        success: true,
        message: 'Two-factor authentication verified successfully.',
        token,
        user: user.toSafeObject(),
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Disable Two-Factor Authentication (requires current password + valid OTP or recovery code)
 * @route   POST /api/security/totp/disable, POST /api/auth/2fa/disable
 * @access  Private
 */
exports.disable = async (req, res, next) => {
  try {
    const { password, code } = req.body;
    const trimmedCode = (code || '').trim();

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Current password is required to disable two-factor authentication.',
      });
    }

    if (!trimmedCode) {
      return res.status(400).json({
        success: false,
        message: 'Authenticator code or recovery code is required to disable two-factor authentication.',
      });
    }

    const user = await User.findById(req.user._id).select('+password +totpSecretEncrypted +totpPendingSecretEncrypted +recoveryCodes');
    if (!user || !user.twoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Two-factor authentication is not currently enabled.',
      });
    }

    // Verify password
    const isPasswordMatch = await user.matchPassword(password);
    if (!isPasswordMatch) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect password. Please verify your current password.',
      });
    }

    // Verify code (TOTP or recovery)
    let isCodeMatch = false;

    if (/^\d{6}$/.test(trimmedCode)) {
      try {
        const secret = decrypt(user.totpSecretEncrypted);
        const result = await otpService.verifyOTP({ secret, code: trimmedCode });
        if (result.valid) {
          isCodeMatch = true;
        }
      } catch (err) {
        console.error('[2FA Disable Verify Error]:', err.message);
      }
    }

    if (!isCodeMatch) {
      const recoveryValid = await verifyAndConsumeRecoveryCode(user, trimmedCode);
      if (recoveryValid) {
        isCodeMatch = true;
      }
    }

    if (!isCodeMatch) {
      return res.status(400).json({
        success: false,
        message: 'Invalid authenticator code or recovery code.',
      });
    }

    // Disable 2FA and remove secrets
    user.twoFactorEnabled = false;
    user.twoFactorEnabledAt = null;
    user.totpSecretEncrypted = null;
    user.totpPendingSecretEncrypted = null;
    user.recoveryCodes = [];

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Two-factor authentication has been disabled.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Regenerate new recovery codes (requires current password)
 * @route   POST /api/security/totp/recovery, POST /api/auth/2fa/recovery
 * @access  Private
 */
exports.regenerateRecoveryCodes = async (req, res, next) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Current password is required to generate new recovery codes.',
      });
    }

    const user = await User.findById(req.user._id).select('+password +recoveryCodes');
    if (!user || !user.twoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Two-factor authentication must be enabled to manage recovery codes.',
      });
    }

    // Verify password
    const isPasswordMatch = await user.matchPassword(password);
    if (!isPasswordMatch) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect password. Please verify your current password.',
      });
    }

    // Invalidate old codes and generate new ones
    const { plaintextCodes, hashedCodes } = generateRecoveryCodes();
    user.recoveryCodes = hashedCodes;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'New recovery codes generated. Please save them in a secure place.',
      recoveryCodes: plaintextCodes,
    });
  } catch (error) {
    next(error);
  }
};
