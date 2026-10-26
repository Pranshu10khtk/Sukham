const express = require('express');
const { getDBStatus } = require('../config/db');

const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    Health check endpoint to verify server and database connectivity
 * @access  Public
 */
router.get('/', (req, res) => {
  const dbStatus = getDBStatus();

  res.status(200).json({
    status: 'ok',
    message: 'Sukham API is running',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    database: {
      status: dbStatus.status,
      connected: dbStatus.isConnected,
    },
  });
});

module.exports = router;
