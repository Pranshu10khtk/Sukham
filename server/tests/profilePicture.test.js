const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const authController = require('../controllers/authController');

const ROOT_DIR = path.join(__dirname, '../..');

test('Default Profile Icon, Cloudinary Removal & Auth Preservation Suite', async (t) => {
  await t.test('1. Verify Engine Active is completely removed from Header.jsx', () => {
    const headerPath = path.join(ROOT_DIR, 'client/src/components/Header.jsx');
    const headerContent = fs.readFileSync(headerPath, 'utf8');

    assert(!headerContent.includes('Engine Active'), 'Header.jsx still contains Engine Active');
    assert(!headerContent.includes('status-pill'), 'Header.jsx still contains status-pill');
    assert(!headerContent.includes('status-indicator-dot'), 'Header.jsx still contains status-indicator-dot');
    assert(!headerContent.includes('Backend Offline'), 'Header.jsx still contains Backend Offline');
  });

  await t.test('2. Unauthenticated access blocked by protect middleware', async () => {
    let capturedStatus = null;
    let capturedBody = null;

    const mockReq = { session: {} };
    const mockRes = {
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      },
    };

    const origEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    try {
      await protect(mockReq, mockRes, () => {});
      assert.equal(capturedStatus, 401);
      assert.equal(capturedBody.success, false);
      assert(capturedBody.message.includes('Please log in'));
    } finally {
      process.env.NODE_ENV = origEnv;
    }
  });

  await t.test('3. User model removes DP/Cloudinary fields while preserving profile & password exclusion', () => {
    assert.equal(User.schema.path('profilePicture'), undefined);
    assert.equal(User.schema.path('avatar'), undefined);
    assert.equal(User.schema.path('cloudinaryPublicId'), undefined);

    const user = new User({
      name: 'Priya Sharma',
      username: 'priya_sharma',
      email: 'priya@sukham.local',
      password: 'password123',
    });

    const safeObj = user.toSafeObject();
    assert.equal(safeObj.name, 'Priya Sharma');
    assert.equal(safeObj.username, 'priya_sharma');
    assert.equal(safeObj.email, 'priya@sukham.local');
    assert.equal(safeObj.profilePicture, undefined);
    assert.equal(safeObj.avatar, undefined);
    assert.equal(safeObj.cloudinaryPublicId, undefined);
    assert.equal(safeObj.password, undefined);
    assert.equal(safeObj.hash, undefined);
  });

  await t.test('4. Cloudinary and profile picture upload files/folders have been removed', () => {
    const removedPaths = [
      'client/src/components/ProfilePictureModal.jsx',
      'client/src/services/cloudinaryService.js',
      'client/src/services/cloudinaryServices.js',
      'server/config/cloudConfig.js',
      'server/config/cloudinary.js',
      'server/middleware/uploadMiddleware.js',
      'server/routes/userRoutes.js',
      'server/uploads',
    ];

    for (const relPath of removedPaths) {
      const absPath = path.join(ROOT_DIR, relPath);
      assert.equal(fs.existsSync(absPath), false, `Expected ${relPath} to be removed`);
    }
  });

  await t.test('5. Backend packages, routes, and controllers contain no Cloudinary/upload handlers', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'server/package.json'), 'utf8'));
    assert.equal(pkg.dependencies?.cloudinary, undefined);
    assert.equal(pkg.dependencies?.multer, undefined);

    assert.equal(authController.uploadProfilePicture, undefined);
    assert.equal(authController.removeProfilePicture, undefined);
    assert.equal(typeof authController.signup, 'function');
    assert.equal(typeof authController.login, 'function');
    assert.equal(typeof authController.logout, 'function');
    assert.equal(typeof authController.getMe, 'function');

    const authRoutes = fs.readFileSync(path.join(ROOT_DIR, 'server/routes/authRoutes.js'), 'utf8');
    assert(!authRoutes.includes('profile-picture'));
    assert(authRoutes.includes('/signup'));
    assert(authRoutes.includes('/login'));
    assert(authRoutes.includes('/logout'));
    assert(authRoutes.includes('/me'));

    const appJs = fs.readFileSync(path.join(ROOT_DIR, 'server/app.js'), 'utf8');
    assert(!appJs.includes('userRoutes'));
    assert(!appJs.includes('/uploads'));
  });

  await t.test('6. Frontend AuthContext and authService remove DP methods while preserving auth', () => {
    const authCtx = fs.readFileSync(path.join(ROOT_DIR, 'client/src/context/AuthContext.jsx'), 'utf8');
    const authService = fs.readFileSync(path.join(ROOT_DIR, 'client/src/services/authService.js'), 'utf8');

    for (const forbidden of ['uploadProfilePicture', 'removeProfilePicture', 'uploadAvatarService', 'uploadToCloudinary', 'cloudinary']) {
      assert(!authCtx.toLowerCase().includes(forbidden.toLowerCase()), `AuthContext should not reference ${forbidden}`);
      assert(!authService.toLowerCase().includes(forbidden.toLowerCase()), `authService should not reference ${forbidden}`);
    }

    for (const preserved of ['login', 'register', 'signup', 'logout', 'getCurrentUser']) {
      assert(authService.includes(preserved), `authService must preserve ${preserved}`);
    }
    assert(authCtx.includes('fetchCurrentUser'));
  });

  await t.test('7. Header, Sidebar, and Settings render UserRound inside circular containers without upload UI', () => {
    const components = [
      { file: 'client/src/components/Header.jsx', containerClass: 'header-profile-btn' },
      { file: 'client/src/components/Sidebar.jsx', containerClass: 'user-avatar-circle' },
      { file: 'client/src/pages/Settings.jsx', containerClass: 'settings-avatar-circle' },
    ];

    for (const { file, containerClass } of components) {
      const content = fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');
      assert(content.includes('UserRound'), `${file} must render UserRound icon`);
      assert(content.includes(containerClass), `${file} must preserve circular container .${containerClass}`);
      assert(!content.includes('<img'), `${file} must not render <img> avatar elements`);
      assert(!content.includes('type="file"'), `${file} must not render file inputs`);
      assert(!content.includes('ProfilePictureModal'), `${file} must not reference ProfilePictureModal`);
    }
  });

  await t.test('8. Example environment files contain no Cloudinary variables', () => {
    const serverEnvExample = fs.readFileSync(path.join(ROOT_DIR, 'server/.env.example'), 'utf8');
    const clientEnvExample = fs.readFileSync(path.join(ROOT_DIR, 'client/.env.example'), 'utf8');

    assert(!serverEnvExample.toLowerCase().includes('cloudinary'));
    assert(!clientEnvExample.toLowerCase().includes('cloudinary'));
  });
});
