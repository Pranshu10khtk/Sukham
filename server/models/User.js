const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    username: {
      type: String,
      trim: true,
      maxlength: [60, 'Username cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Do not expose password by default in queries
    },
    // Two-Factor Authentication (TOTP via Go service)
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorEnabledAt: {
      type: Date,
      default: null,
    },
    totpSecretEncrypted: {
      type: String,
      default: null,
      select: false, // Never expose encrypted active secret by default
    },
    totpPendingSecretEncrypted: {
      type: String,
      default: null,
      select: false, // Never expose pending secret
    },
    recoveryCodes: {
      type: [
        {
          codeHash: { type: String, required: true },
          used: { type: Boolean, default: false },
          usedAt: { type: Date, default: null },
        },
      ],
      default: [],
      select: false, // Never expose recovery code hashes
    },
    // Notification & Push Preferences
    notificationPreferences: {
      pushEnabled: { type: Boolean, default: true },
      taskReminders: { type: Boolean, default: true },
      dueDateReminders: { type: Boolean, default: true },
      quietHours: {
        enabled: { type: Boolean, default: false },
        start: { type: String, default: '22:00' },
        end: { type: String, default: '07:00' },
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Ensure name and username mirror each other if one is omitted
userSchema.pre('validate', function (next) {
  if (this.username && !this.name) {
    this.name = this.username;
  }
  if (this.name && !this.username) {
    this.username = this.name;
  }
  if (!this.name && !this.username) {
    this.name = 'Sukham Traveler';
    this.username = 'Sukham Traveler';
  }
  next();
});

// Hash password before saving if modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method using bcryptjs
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password || !enteredPassword) {
    return false;
  }
  return await bcrypt.compare(enteredPassword, this.password);
};

// Virtual getter for 'hash' so code or inspection expecting user.hash receives the password hash
userSchema.virtual('hash').get(function () {
  return this.password;
});

// Safe profile object helper - never exposes password or TOTP secrets
userSchema.methods.toSafeObject = function () {
  return {
    _id: this._id,
    name: this.name,
    username: this.username || this.name,
    email: this.email,
    twoFactorEnabled: Boolean(this.twoFactorEnabled),
    twoFactorEnabledAt: this.twoFactorEnabledAt || null,
    notificationPreferences: this.notificationPreferences || {
      pushEnabled: true,
      taskReminders: true,
      dueDateReminders: true,
      quietHours: { enabled: false, start: '22:00', end: '07:00' },
    },
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

// Explicitly bind to 'users' collection in MongoDB
module.exports = mongoose.model('User', userSchema, 'users');
