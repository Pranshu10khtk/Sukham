const dotenv = require('dotenv');

// Load environment variables before importing app
dotenv.config();

const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Start HTTP Server
const server = app.listen(PORT, () => {
  console.log(`[Sukham Server] Running on http://localhost:${PORT}`);
  console.log(`[Sukham Server] Health check available at http://localhost:${PORT}/api/health`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`[Sukham Server] Unhandled Rejection: ${err.message}`);
});

module.exports = server;
