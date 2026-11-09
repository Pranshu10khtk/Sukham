const express = require('express');
const router = express.Router();
const {
  signup,
  login,
  logout,
  getMe,
} = require('../controllers/authController');

// Registration routes
router.post('/signup', signup);
router.post('/register', signup);

// Authentication & Session routes
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', getMe);

module.exports = router;
