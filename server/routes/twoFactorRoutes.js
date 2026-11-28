const express = require('express');
const router = express.Router();
const {
  getStatus,
  setup,
  verifySetup,
  cancelSetup,
  verifyLogin,
  disable,
  regenerateRecoveryCodes,
} = require('../controllers/twoFactorController');
const { protect } = require('../middleware/authMiddleware');

// Public login challenge verification route
router.post('/verify-login', verifyLogin);

// Protected 2FA management routes
router.get('/status', protect, getStatus);
router.post('/setup', protect, setup);
router.post('/verify-setup', protect, verifySetup);
router.post('/cancel-setup', protect, cancelSetup);
router.post('/disable', protect, disable);
router.post('/recovery', protect, regenerateRecoveryCodes);

module.exports = router;
