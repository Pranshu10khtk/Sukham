const mongoose = require('mongoose');
const passport = require('passport');
const User = require('../models/User');

// Serialize user into session (store user ID)
passport.serializeUser((user, done) => {
  done(null, user._id || user.id);
});

// Deserialize user from session (load user from DB without password)
passport.deserializeUser(async (id, done) => {
  try {
    if (!id || !mongoose.isValidObjectId(id)) {
      return done(null, false);
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return done(null, false);
    }
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;

