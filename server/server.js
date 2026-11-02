const dotenv = require('dotenv');

// Load environment variables before importing application
dotenv.config();

const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

/**
 * Start Express HTTP server only after database connects successfully
 */
async function startServer() {
  const isConnected = await connectDB();

  if (!isConnected) {
    console.error('\n[Sukham Server] Startup halted: Unable to connect to MongoDB.');
    console.error('[Sukham Server] Please verify your MongoDB service or MONGODB_URI in server/.env.\n');
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`[Sukham Server] Running on http://localhost:${PORT}`);
    console.log(`[Sukham Server] Health check: http://localhost:${PORT}/api/health`);
    console.log(`[Sukham Server] Tasks API:    http://localhost:${PORT}/api/tasks`);
    console.log(`==================================================\n`);
  });

  server.on('error', (err) => {
    console.error(`[Sukham Server] Server error: ${err.message}`);
  });

  process.on('unhandledRejection', (err) => {
    console.error(`[Sukham Server] Unhandled Rejection: ${err?.message || err}`);
  });

  process.on('uncaughtException', (err) => {
    console.error(`[Sukham Server] Uncaught Exception: ${err?.stack || err?.message || err}`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
