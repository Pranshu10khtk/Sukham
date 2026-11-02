const mongoose = require('mongoose');

/**
 * Connect to MongoDB database via Mongoose.
 * Fails gracefully with informative logs if configuration is missing
 * or if the MongoDB server is unreachable.
 */
const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI;

  if (!mongoURI) {
    console.error(
      '\n[Sukham DB Error] MONGODB_URI is not defined in your environment variables.\n' +
      'Please check your server/.env file and provide a valid MongoDB connection string.\n'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoURI);
    console.log(`[Sukham DB] MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(
      `\n[Sukham DB Error] Failed to connect to MongoDB:\n${error.message}\n` +
      'Ensure your local MongoDB daemon is running or verify your MongoDB Atlas URI in server/.env.\n'
    );
    return false;
  }
};

/**
 * Helper to get current database connection state
 * readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
 */
const getDBStatus = () => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = mongoose.connection.readyState;
  return {
    stateCode: state,
    status: states[state] || 'unknown',
    isConnected: state === 1,
  };
};

module.exports = { connectDB, getDBStatus };

