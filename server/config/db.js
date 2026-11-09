const path = require('path');
const mongoose = require('mongoose');
const dns = require('dns');

// Ensure server/.env is loaded if db.js is imported directly without server.js
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// Prevent unhandled error events on mongoose connection
mongoose.connection.on('error', (err) => {
  console.error('[Sukham DB Event Error]:', err?.message || err);
});

// Fallback to reliable public DNS resolvers to prevent Windows SRV lookup failures (querySrv ECONNREFUSED)
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // If setServers fails in some restricted environments, continue with system defaults
}

/**
 * Resolve the local fallback MongoDB URI.
 */
const getLocalMongoUri = () =>
  process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/sukham';

/**
 * Resolve the canonical MongoDB URI.
 * Priority: ATLAS_URL -> MONGODB_URI -> MONGO_URI -> LOCAL_MONGODB_URI -> default local
 * Ensures the target database name ('sukham') is included.
 */
const getMongoUri = () => {
  let uri =
    process.env.ATLAS_URL ||
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    getLocalMongoUri();

  // Ensure Atlas SRV connection string specifies the database name 'sukham'
  if (uri.startsWith('mongodb+srv://')) {
    // If ending with a slash (e.g. mongodb.net/)
    if (uri.endsWith('.mongodb.net/')) {
      uri = uri + 'sukham?retryWrites=true&w=majority';
    } else if (uri.endsWith('.mongodb.net')) {
      uri = uri + '/sukham?retryWrites=true&w=majority';
    }
  }

  return uri;
};

/**
 * Connect to MongoDB database via Mongoose.
 * Falls back to LOCAL_MONGODB_URI in non-production environments if remote Atlas is unreachable.
 */
const connectDB = async () => {
  const mongoURI = getMongoUri();
  const localURI = getLocalMongoUri();

  if (!mongoURI) {
    console.error(
      '\n[Sukham DB Error] No MongoDB connection string found.\n' +
      'Please check your server/.env file and provide MONGODB_URI or ATLAS_URL.\n'
    );
    return false;
  }

  const isAtlas = mongoURI.startsWith('mongodb+srv://');

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`\n==================================================`);
    console.log(`[Sukham DB] Connected successfully to ${isAtlas ? 'MongoDB Atlas' : 'Local MongoDB'}`);
    console.log(`[Sukham DB] Host:     ${conn.connection.host}`);
    console.log(`[Sukham DB] Database: ${conn.connection.name}`);
    console.log(`==================================================\n`);
    return true;
  } catch (error) {
    console.error(`\n[Sukham DB Error] Failed to connect to MongoDB:\n${error.message}`);

    if (error.message.includes('IP that isn\'t whitelisted') || error.message.includes('SSL alert number 80')) {
      console.error(
        '\n[Atlas IP Whitelist Required]:' +
        '\nYour current IP address is not whitelisted on MongoDB Atlas.' +
        '\nTo fix this:' +
        '\n1. Go to https://cloud.mongodb.com/' +
        '\n2. Navigate to "Network Access" in the left sidebar.' +
        '\n3. Click "Add IP Address" and select "Add Current IP Address" or "Allow Access from Anywhere (0.0.0.0/0)".' +
        '\n4. Wait 1 minute for changes to take effect and restart the server.\n'
      );
    } else if (error.message.includes('ECONNREFUSED') && !isAtlas) {
      console.error(
        '\n[Local MongoDB Notice]: Local MongoDB service is not running on port 27017.' +
        '\nEither start mongod locally or provide your ATLAS_URL in server/.env.\n'
      );
    }

    // Attempt local MongoDB fallback in development when primary remote connection fails
    if (process.env.NODE_ENV !== 'production' && localURI && localURI !== mongoURI) {
      try {
        console.warn(`[Sukham DB] Attempting local MongoDB fallback (${localURI})...`);
        const localConn = await mongoose.connect(localURI, {
          serverSelectionTimeoutMS: 3000,
        });
        console.log(`\n==================================================`);
        console.log('[Sukham DB] Connected successfully to Local MongoDB (fallback)');
        console.log(`[Sukham DB] Host:     ${localConn.connection.host}`);
        console.log(`[Sukham DB] Database: ${localConn.connection.name}`);
        console.log(`==================================================\n`);
        return true;
      } catch (localError) {
        console.error(`[Sukham DB Error] Local MongoDB fallback failed: ${localError.message}`);
      }
    }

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
    database: mongoose.connection.name || 'unknown',
  };
};

module.exports = { connectDB, getDBStatus, getMongoUri, getLocalMongoUri };
