const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const passport = require('./config/passport');
const authRoutes = require('./routes/authRoutes');
const twoFactorRoutes = require('./routes/twoFactorRoutes');
const taskRoutes = require('./routes/taskRoutes');
const noteRoutes = require('./routes/noteRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const healthRoutes = require('./routes/healthRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

const isProduction = process.env.NODE_ENV === 'production';
const useCrossSiteCookies = isProduction || Boolean(process.env.RENDER);

// Trust first proxy in production (for secure cookies behind reverse proxies/render/railway/vercel)
if (useCrossSiteCookies) {
  app.set('trust proxy', 1);
}

// Enable CORS for client development and configured origins with credentials support
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://sukham-khaki.vercel.app',
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim()) : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (!origin) return callback(null, true);

      // Check explicit allowed origins, local dev/LAN origins, or any Vercel deployment preview/production
      const isPrivateLanOrigin =
        !isProduction &&
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(
          origin
        );

      const isAllowed =
        allowedOrigins.includes(origin) ||
        isPrivateLanOrigin ||
        /^https:\/\/([a-zA-Z0-9-]+\.)*vercel\.app$/.test(origin);

      if (isAllowed) {
        return callback(null, true);
      }
      return callback(new Error(`CORS error: Origin ${origin} not permitted`));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
  })
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * Resilient Mongoose-backed MongoStore wrapper.
 * Reuses the active Mongoose MongoClient (whether primary Atlas or local fallback)
 * instead of creating an isolated client that permanently fails on transient startup errors.
 */
class MongooseSessionStore extends session.Store {
  constructor() {
    super();
    this.activeStore = null;
    this.activeClient = null;
    this.activeDbName = null;

    mongoose.connection.on('disconnected', () => {
      this.reset();
    });
  }

  reset() {
    this.activeStore = null;
    this.activeClient = null;
    this.activeDbName = null;
  }

  _getStore() {
    if (mongoose.connection.readyState !== 1) {
      return null;
    }

    const client = mongoose.connection.getClient();
    const dbName = mongoose.connection.name || undefined;

    if (!this.activeStore || this.activeClient !== client || this.activeDbName !== dbName) {
      this.activeClient = client;
      this.activeDbName = dbName;
      this.activeStore = MongoStore.create({
        client,
        dbName,
        collectionName: 'sessions',
        ttl: 14 * 24 * 60 * 60, // 14 days expiration
        autoRemove: 'native',
        touchAfter: 24 * 3600, // Lazy session update once a day unless data changed
      });

      if (this.activeStore.collectionP) {
        this.activeStore.collectionP.catch((err) => {
          console.error('[Sukham Session Store Collection Error]:', err.message);
        });
      }

      this.activeStore.on('error', (err) => {
        console.error('[Sukham Session Store Error]:', err.message);
      });
    }

    return this.activeStore;
  }

  get(sid, callback) {
    const store = this._getStore();
    if (!store) {
      return callback(null, null);
    }

    store.get(sid, (err, sess) => {
      if (err) {
        console.error('[Sukham Session Get Error]:', err.message);
        return callback(null, null);
      }
      return callback(null, sess);
    });
  }

  set(sid, sess, callback = () => {}) {
    const store = this._getStore();
    if (!store) {
      return callback(new Error('Database connection is unavailable to save session.'));
    }
    return store.set(sid, sess, callback);
  }

  destroy(sid, callback = () => {}) {
    const store = this._getStore();
    if (!store) {
      return callback(null);
    }
    store.destroy(sid, (err) => {
      if (err) {
        console.error('[Sukham Session Destroy Error]:', err.message);
      }
      return callback(null);
    });
  }

  touch(sid, sess, callback = () => {}) {
    const store = this._getStore();
    if (!store) {
      return callback(null);
    }
    return store.touch(sid, sess, callback);
  }
}

const sessionStore = new MongooseSessionStore();

// Express Session Configuration with MongoDB Store
app.use(
  session({
    name: 'sukham.sid',
    secret: process.env.SESSION_SECRET || 'sukham-mindful-session-secret-calm-2026',
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      httpOnly: true, // Prevents XSS script access
      secure: useCrossSiteCookies, // HTTPS only in production / Render
      sameSite: useCrossSiteCookies ? 'none' : 'lax', // 'none' required for cross-domain cookie exchange between Vercel and Render
      maxAge: 14 * 24 * 60 * 60 * 1000, // 14 days in milliseconds
    },
  })
);

// Initialize Passport and session restoration
app.use(passport.initialize());
app.use(passport.session());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/auth/2fa', twoFactorRoutes);
app.use('/api/security/totp', twoFactorRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/health', healthRoutes);
app.use('/health', healthRoutes);

// Fallback & Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
