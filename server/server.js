const path = require('path');
const dotenv = require('dotenv');

// Load server/.env reliably regardless of current working directory
dotenv.config({ path: path.join(__dirname, '.env') });

// Global process error handlers to prevent nodemon crashes during transient network issues
process.on('unhandledRejection', (err) => {
  console.error(`[Sukham Server] Unhandled Rejection:`, err?.message || err);
});

process.on('uncaughtException', (err) => {
  console.error(`[Sukham Server] Uncaught Exception:`, err?.stack || err?.message || err);
});

const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

/**
 * Start Express HTTP server and initialize database connection
 */
async function startServer() {
  // Start Express server so proxy and health checks respond immediately
  const server = app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`[Sukham Server] Running on http://localhost:${PORT}`);
    console.log(`[Sukham Server] Health check: http://localhost:${PORT}/api/health`);
    console.log(`[Sukham Server] Tasks API:    http://localhost:${PORT}/api/tasks`);
    console.log(`==================================================\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[Sukham Server Error] Port ${PORT} is already in use. Please stop the conflicting process or choose another port.`);
    } else {
      console.error(`[Sukham Server] Server error: ${err.message}`);
    }
  });

  // Attempt database connection
  const isConnected = await connectDB();
  if (!isConnected) {
    console.warn('[Sukham Server] Express is running, but MongoDB connection is pending.');
  }

  // Initialize automated background reminder scheduler
  const { startReminderScheduler } = require('./services/reminderScheduler');
  if (process.env.NODE_ENV !== 'test') {
    startReminderScheduler();
  }

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
