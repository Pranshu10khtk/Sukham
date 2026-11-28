const express = require('express');
const router = express.Router();
const {
  signup,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  deleteAccount,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Registration routes
router.post('/signup', signup);
router.post('/register', signup);

// Authentication & Session routes
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', getMe);

// Profile Management (requires active authentication)
router.put('/profile', protect, updateProfile);
router.put('/me', protect, updateProfile);

// Password Management (requires active authentication)
router.post('/change-password', protect, changePassword);
router.put('/change-password', protect, changePassword);

// Account Deletion (requires active authentication)
router.delete('/delete-account', protect, deleteAccount);
router.delete('/me', protect, deleteAccount);

module.exports = router;
