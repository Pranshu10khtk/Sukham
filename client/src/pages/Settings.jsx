import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  UserRound,
  Shield,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  RotateCw,
  AlertTriangle,
  Pencil,
  Check,
  ShieldCheck,
  Smartphone,
  Copy,
  RefreshCw,
  QrCode,
  BellRing,
  Download,
  Send,
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import {
  changePassword as changePasswordService,
  updateProfile as updateProfileService,
  getTwoFactorStatus,
  setupTwoFactor,
  verifyTwoFactorSetup,
  cancelTwoFactorSetup,
  disableTwoFactor,
  regenerateRecoveryCodes,
} from '../services/authService';
import { useNavigate } from 'react-router-dom';
import DeleteAccountSection from '../components/DeleteAccountSection';

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  // Profile Edit state
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Notifications & PWA state
  const {
    isSupported,
    permission,
    isSubscribed,
    preferences,
    devices,
    subscribe,
    unsubscribe,
    savePreferences,
    sendTest,
  } = useNotifications();

  const [isSubscribing, setIsSubscribing] = useState(false);
  const [notifyNotice, setNotifyNotice] = useState('');
  const [notifyError, setNotifyError] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);

  // Check PWA installation state and beforeinstallprompt event
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isAppStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;
      setIsStandalone(isAppStandalone);

      const handleBeforeInstall = (e) => {
        e.preventDefault();
        setInstallPrompt(e);
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstall);
      return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    }
  }, []);

  const handleInstallPWA = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      setNotifyNotice('Sukham was installed successfully!');
    }
  };

  const handleTogglePush = async () => {
    setNotifyError('');
    setNotifyNotice('');
    setIsSubscribing(true);
    try {
      if (isSubscribed) {
        await unsubscribe();
        setNotifyNotice('Notifications are turned off on this device.');
      } else {
        const ua = navigator.userAgent;
        let deviceName = 'Desktop Browser';
        if (/Android/i.test(ua)) deviceName = 'Android Device';
        else if (/iPhone|iPad/i.test(ua)) deviceName = 'iOS Device';
        else if (/Mac/i.test(ua)) deviceName = 'Mac Browser';
        else if (/Windows/i.test(ua)) deviceName = 'Windows PC';

        await subscribe(deviceName);
        setNotifyNotice('Notifications are enabled on this device.');
      }
    } catch (err) {
      if (permission === 'denied' || err.message?.includes('denied')) {
        setNotifyError('Notifications are blocked in your browser settings. Please allow notifications in your browser and try again.');
      } else {
        setNotifyError(err.message || "We couldn't turn on notifications right now. Please try again.");
      }
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleUpdatePreference = async (key, val) => {
    setNotifyError('');
    try {
      await savePreferences({ [key]: val });
      setNotifyNotice('Preferences updated.');
    } catch (err) {
      setNotifyError(err.message || 'Failed to update preferences.');
    }
  };

  const handleUpdateQuietHours = async (field, val) => {
    setNotifyError('');
    try {
      const current = preferences?.quietHours || { enabled: false, start: '22:00', end: '07:00' };
      const updatedQuiet = { ...current, [field]: val };
      await savePreferences({ quietHours: updatedQuiet });
      setNotifyNotice('Quiet hours updated.');
    } catch (err) {
      setNotifyError(err.message || 'Failed to update quiet hours.');
    }
  };

  const handleSendTestNotification = async () => {
    setNotifyError('');
    setNotifyNotice('');
    setIsSendingTest(true);
    try {
      await sendTest();
      setNotifyNotice('Test notification sent! Check your device notifications.');
    } catch (err) {
      setNotifyError(err.message || 'Failed to send test notification.');
    } finally {
      setIsSendingTest(false);
    }
  };

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !window.MSStream;

  // Change Password state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // Two-Factor Authentication (2FA) State
  const [twoFactorInfo, setTwoFactorInfo] = useState({
    enabled: Boolean(user?.twoFactorEnabled),
    enabledAt: user?.twoFactorEnabledAt || null,
    remainingRecoveryCodes: 0,
  });
  const [twoFactorMode, setTwoFactorMode] = useState('idle'); // 'idle' | 'setup' | 'recovery_codes' | 'disable' | 'regenerate'
  const [setupData, setSetupData] = useState(null); // { qrCodeDataUri, secret, url }
  const [setupCode, setSetupCode] = useState('');
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);

  // Recovery codes display
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState([]);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Disable 2FA state
  const [disablePassword, setDisablePassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [isDisabling2fa, setIsDisabling2fa] = useState(false);
  const [disableError, setDisableError] = useState('');

  // Regenerate recovery codes state
  const [regenPassword, setRegenPassword] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState('');

  // Fetch 2FA status from server
  useEffect(() => {
    let isMounted = true;
    async function loadStatus() {
      try {
        const res = await getTwoFactorStatus();
        if (isMounted && res.success) {
          setTwoFactorInfo({
            enabled: res.enabled,
            enabledAt: res.enabledAt,
            remainingRecoveryCodes: res.remainingRecoveryCodes || 0,
          });
        }
      } catch {
        if (isMounted && user) {
          setTwoFactorInfo({
            enabled: Boolean(user.twoFactorEnabled),
            enabledAt: user.twoFactorEnabledAt || null,
            remainingRecoveryCodes: 0,
          });
        }
      }
    }
    loadStatus();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Handle starting 2FA setup
  const handleStartSetup = async () => {
    setSetupError('');
    setIsSettingUp(true);
    try {
      const res = await setupTwoFactor();
      setSetupData(res);
      setTwoFactorMode('setup');
      setSetupCode('');
      setCopiedKey(false);
    } catch (err) {
      setSetupError(err.message || 'Failed to start 2FA setup.');
    } finally {
      setIsSettingUp(false);
    }
  };

  // Handle verifying and completing 2FA setup
  const handleVerifySetup = async (e) => {
    e.preventDefault();
    setSetupError('');

    const trimmed = setupCode.trim();
    if (!trimmed || trimmed.length !== 6) {
      setSetupError('Please enter the 6-digit code from your authenticator app.');
      return;
    }

    setIsSettingUp(true);
    try {
      const res = await verifyTwoFactorSetup(trimmed);
      if (res.user) {
        setUser(res.user);
      }
      setTwoFactorInfo({
        enabled: true,
        enabledAt: res.user?.twoFactorEnabledAt || new Date().toISOString(),
        remainingRecoveryCodes: (res.recoveryCodes || []).length,
      });
      setFreshRecoveryCodes(res.recoveryCodes || []);
      setTwoFactorMode('recovery_codes');
      setSetupData(null);
      setSetupCode('');
    } catch (err) {
      setSetupError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsSettingUp(false);
    }
  };

  // Handle cancelling 2FA setup
  const handleCancelSetup = async () => {
    await cancelTwoFactorSetup();
    setTwoFactorMode('idle');
    setSetupData(null);
    setSetupCode('');
    setSetupError('');
  };

  // Handle disabling 2FA
  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setDisableError('');

    if (!disablePassword) {
      setDisableError('Please enter your current password.');
      return;
    }

    if (!disableCode.trim()) {
      setDisableError('Please enter your 6-digit authenticator code or recovery code.');
      return;
    }

    setIsDisabling2fa(true);
    try {
      const res = await disableTwoFactor({
        password: disablePassword,
        code: disableCode.trim(),
      });
      if (res.user) {
        setUser(res.user);
      }
      setTwoFactorInfo({
        enabled: false,
        enabledAt: null,
        remainingRecoveryCodes: 0,
      });
      setTwoFactorMode('idle');
      setDisablePassword('');
      setDisableCode('');
    } catch (err) {
      setDisableError(err.message || 'Failed to disable two-factor authentication.');
    } finally {
      setIsDisabling2fa(false);
    }
  };

  // Handle regenerating recovery codes
  const handleRegenerateCodes = async (e) => {
    e.preventDefault();
    setRegenError('');

    if (!regenPassword) {
      setRegenError('Please enter your current password.');
      return;
    }

    setIsRegenerating(true);
    try {
      const res = await regenerateRecoveryCodes(regenPassword);
      setFreshRecoveryCodes(res.recoveryCodes || []);
      setTwoFactorInfo((prev) => ({ ...prev, remainingRecoveryCodes: (res.recoveryCodes || []).length }));
      setTwoFactorMode('recovery_codes');
      setRegenPassword('');
    } catch (err) {
      setRegenError(err.message || 'Failed to generate new recovery codes.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleNameSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const trimmed = nameInput.trim();
    if (!trimmed) {
      setProfileError('Please provide a valid name.');
      return;
    }

    if (trimmed.length > 60) {
      setProfileError('Name cannot exceed 60 characters.');
      return;
    }

    setIsSavingName(true);
    try {
      const res = await updateProfileService({ name: trimmed });
      if (res.user) {
        setUser(res.user);
      } else {
        setUser((prev) => ({ ...prev, name: trimmed, username: trimmed }));
      }
      setProfileSuccess('Name updated successfully.');
      setIsEditingName(false);
    } catch (err) {
      setProfileError(err.message || 'Failed to update name.');
    } finally {
      setIsSavingName(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    // 1. Required fields
    if (!oldPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setPasswordError('All password fields are required.');
      return;
    }

    // 2. Minimum length
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }

    // 3. Match confirmation
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    // 4. Must differ from old password
    if (oldPassword === newPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await changePasswordService({
        oldPassword,
        newPassword,
        confirmPassword,
      });
      setPasswordSuccess(res.message || 'Password updated successfully.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowOldPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const formattedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    : 'Recently';

  return (
    <div className="view-page settings-view">
      {/* Header */}
      <section className="view-header">
        <div className="view-title-group">
          <div
            className="view-icon-badge"
            style={{ backgroundColor: 'var(--bg-sage)', color: 'var(--forest-primary)' }}
          >
            <SettingsIcon size={22} />
          </div>
          <div>
            <h1 className="view-title">Settings & Profile</h1>

          </div>
        </div>
      </section>

      <div className="settings-grid">
        {/* Profile Card */}
        <div className="settings-card">
          <div className="settings-card-header">
            <UserRound size={18} color="var(--forest-primary)" />
            <h2 className="settings-card-title">Profile Information</h2>
          </div>

          {profileSuccess && (
            <div className="settings-alert-success" role="status" style={{ marginBottom: '16px' }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div className="settings-alert-error" role="alert" style={{ marginBottom: '16px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{profileError}</span>
            </div>
          )}

          <div className="settings-avatar-management-row">
            <div className="settings-avatar-circle">
              <UserRound size={28} />
            </div>
            <div className="settings-avatar-meta">
              <span className="settings-avatar-name">{user?.name || 'Sukham Traveler'}</span>
              <span className="settings-avatar-email">{user?.email || 'user@sukham.local'}</span>
            </div>
          </div>

          {/* Edit Name Section */}
          {isEditingName && (
            <div className="edit-name-section">
              <div className="settings-section-subtitle-row">
                <Pencil size={15} color="var(--forest-primary)" />
                <h3 className="settings-section-subtitle">Edit Your Name</h3>
              </div>
              <form onSubmit={handleNameSubmit} className="edit-name-form" noValidate>
                <div className="password-field-group">
                  <div className="label-with-hint">
                    <label htmlFor="edit-name-input" className="field-label-text">
                      Full Name
                    </label>
                    <span className="field-hint-text">Max 60 characters</span>
                  </div>
                  <input
                    id="edit-name-input"
                    type="text"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (profileError) setProfileError('');
                    }}
                    placeholder="Enter your full name"
                    maxLength={60}
                    className="password-input"
                    disabled={isSavingName}
                    required
                    autoFocus
                  />
                </div>

                <div className="edit-name-actions">
                  <button
                    type="submit"
                    className="btn-save-name"
                    disabled={isSavingName || !nameInput.trim()}
                  >
                    {isSavingName ? (
                      <>
                        <RotateCw size={14} className="spin-icon" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Check size={14} />
                        <span>Save Name</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn-cancel-edit"
                    onClick={() => {
                      setIsEditingName(false);
                      setProfileError('');
                    }}
                    disabled={isSavingName}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="settings-field-group">
            <div className="settings-field">
              <span className="field-label">Full Name</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="field-value">{user?.name || 'Sukham Traveler'}</span>
                {!isEditingName && (
                  <button
                    type="button"
                    className="btn-field-edit"
                    onClick={() => {
                      setNameInput(user?.name || '');
                      setIsEditingName(true);
                      setProfileError('');
                      setProfileSuccess('');
                    }}
                    title="Edit your name"
                    aria-label="Edit your name"
                  >
                    <Pencil size={12} />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            </div>

            <div className="settings-field">
              <span className="field-label">Email Address</span>
              <span className="field-value">{user?.email || 'user@sukham.local'}</span>
            </div>

            <div className="settings-field">
              <span className="field-label">Member Since</span>
              <span className="field-value">{formattedDate}</span>
            </div>
          </div>
        </div>

        {/* Security & Session */}
        <div className="settings-card">
          <div className="settings-card-header">
            <Shield size={18} color="var(--forest-primary)" />
            <h2 className="settings-card-title">Security & Session</h2>
          </div>

          <div className="security-info-box">
            <p>
              Keep your account secure by updating your password regularly.
            </p>
          </div>

          {/* Change Password Feature */}
          <div className="change-password-section">
            <div className="settings-section-subtitle-row">
              <KeyRound size={16} color="var(--forest-primary)" />
              <h3 className="settings-section-subtitle">Change Password</h3>
            </div>

            {passwordError && (
              <div className="settings-alert-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div className="settings-alert-success" role="status">
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="password-form" noValidate>
              {/* 1. Old Password */}
              <div className="password-field-group">
                <label htmlFor="old-password" className="field-label-text">
                  Old Password
                </label>
                <div className="password-input-wrapper">
                  <input
                    id="old-password"
                    name="oldPassword"
                    type={showOldPassword ? 'text' : 'password'}
                    placeholder="Enter current password"
                    value={oldPassword}
                    onChange={(e) => {
                      setOldPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    className="password-input"
                    disabled={isUpdatingPassword}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowOldPassword(!showOldPassword)}
                    aria-label={showOldPassword ? 'Hide old password' : 'Show old password'}
                    title={showOldPassword ? 'Hide password' : 'Show password'}
                    tabIndex={0}
                  >
                    {showOldPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* 2. New Password */}
              <div className="password-field-group">
                <div className="label-with-hint">
                  <label htmlFor="new-password" className="field-label-text">
                    New Password
                  </label>
                  <span className="field-hint-text">Minimum 8 characters</span>
                </div>
                <div className="password-input-wrapper">
                  <input
                    id="new-password"
                    name="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    className="password-input"
                    disabled={isUpdatingPassword}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    title={showNewPassword ? 'Hide password' : 'Show password'}
                    tabIndex={0}
                  >
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* 3. Confirm New Password */}
              <div className="password-field-group">
                <label htmlFor="confirm-password" className="field-label-text">
                  Confirm New Password
                </label>
                <div className="password-input-wrapper">
                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    className="password-input"
                    disabled={isUpdatingPassword}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    title={showConfirmPassword ? 'Hide password' : 'Show password'}
                    tabIndex={0}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* 4. Update Password Button */}
              <button
                type="submit"
                className="btn-update-password"
                disabled={isUpdatingPassword}
              >
                {isUpdatingPassword ? (
                  <>
                    <RotateCw size={14} className="spin-icon" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Update Password</span>
                )}
              </button>
            </form>
          </div>

          <div className="settings-divider" />

          {/* Two-Factor Authentication (2FA) Section */}
          <div className="two-factor-settings-section">
            <div className="settings-section-subtitle-row" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="var(--forest-primary)" />
                <h3 className="settings-section-subtitle">Two-Factor Authentication (2FA)</h3>
              </div>
              <span
                className={`two-factor-status-pill ${twoFactorInfo.enabled ? 'enabled' : 'disabled'}`}
              >
                {twoFactorInfo.enabled ? 'Active & Protected' : 'Not Enabled'}
              </span>
            </div>

            <p className="two-factor-section-desc">
              Add an extra layer of security to your account. When enabled, you'll need your password and a 6-digit code from your authenticator app to sign in.
            </p>

            {/* Error & Success Messages */}
            {setupError && (
              <div className="settings-alert-error" role="alert" style={{ marginBottom: '14px' }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{setupError}</span>
              </div>
            )}

            {/* STATE 1: 2FA Disabled & Idle */}
            {!twoFactorInfo.enabled && twoFactorMode === 'idle' && (
              <div className="two-factor-disabled-card">
                <div className="two-factor-info-list">
                  <div className="two-factor-info-item">
                    <Smartphone size={16} className="two-factor-bullet-icon" />
                    <span>Compatible with Google Authenticator, Microsoft Authenticator & 1Password</span>
                  </div>
                  <div className="two-factor-info-item">
                    <KeyRound size={16} className="two-factor-bullet-icon" />
                    <span>Includes 8 one-time backup recovery codes for emergency access</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-enable-2fa"
                  onClick={handleStartSetup}
                  disabled={isSettingUp}
                >
                  {isSettingUp ? (
                    <>
                      <RotateCw size={14} className="spin-icon" />
                      <span>Requesting QR Code...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      <span>Enable Authenticator App</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* STATE 2: Setup In Progress */}
            {twoFactorMode === 'setup' && setupData && (
              <div className="two-factor-setup-card">
                <div className="setup-steps-container">
                  <div className="setup-step">
                    <span className="step-tag">Step 1 — Scan QR Code</span>
                    <p className="step-instruction">
                      Scan this barcode using Google Authenticator, Microsoft Authenticator, or any TOTP application.
                    </p>

                    <div className="qr-code-frame">
                      {setupData.qrCodeDataUri ? (
                        <div
                          className="qr-code-image"
                          style={{
                            backgroundImage: `url(${setupData.qrCodeDataUri})`,
                            backgroundSize: 'contain',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat',
                            width: '200px',
                            height: '200px',
                          }}
                          role="img"
                          aria-label="Two Factor QR Code"
                        />
                      ) : (
                        <div className="qr-code-placeholder">
                          <QrCode size={40} color="var(--text-muted)" />
                        </div>
                      )}
                    </div>

                    <div className="manual-key-wrapper">
                      <span className="manual-key-label">Can't scan? Enter key manually:</span>
                      <div className="manual-key-box">
                        <code className="manual-key-code">{setupData.secret}</code>
                        <button
                          type="button"
                          className="btn-copy-key"
                          onClick={() => {
                            navigator.clipboard.writeText(setupData.secret);
                            setCopiedKey(true);
                            setTimeout(() => setCopiedKey(false), 2000);
                          }}
                          title="Copy setup key"
                          aria-label="Copy setup key"
                        >
                          {copiedKey ? <Check size={14} color="var(--forest-primary)" /> : <Copy size={14} />}
                          <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="setup-step">
                    <span className="step-tag">Step 2 — Verify Code</span>
                    <p className="step-instruction">
                      Enter the 6-digit code currently shown in your authenticator app to activate two-factor authentication.
                    </p>

                    <form onSubmit={handleVerifySetup} className="setup-verify-form" noValidate>
                      <div className="password-field-group">
                        <label htmlFor="setup-otp-input" className="field-label-text">
                          6-Digit Authenticator Code
                        </label>
                        <input
                          id="setup-otp-input"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          value={setupCode}
                          onChange={(e) => {
                            setSetupCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                            if (setupError) setSetupError('');
                          }}
                          className="password-input otp-large-input"
                          autoFocus
                          disabled={isSettingUp}
                          required
                        />
                      </div>

                      <div className="setup-actions-row">
                        <button
                          type="submit"
                          className="btn-verify-enable"
                          disabled={isSettingUp || setupCode.length !== 6}
                        >
                          {isSettingUp ? (
                            <>
                              <RotateCw size={14} className="spin-icon" />
                              <span>Verifying...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={15} />
                              <span>Verify & Enable</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          className="btn-cancel-setup"
                          onClick={handleCancelSetup}
                          disabled={isSettingUp}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* STATE 3: Fresh Recovery Codes Display */}
            {twoFactorMode === 'recovery_codes' && freshRecoveryCodes.length > 0 && (
              <div className="recovery-codes-card" role="region" aria-label="Backup recovery codes">
                <div className="recovery-codes-header">
                  <div className="recovery-badge">
                    <CheckCircle2 size={16} color="var(--forest-primary)" />
                    <span>Save Your Recovery Codes</span>
                  </div>
                  <p className="recovery-codes-comment">
                    These 8 one-time codes can be used to sign in if you ever lose access to your authenticator device. <strong>Each code can only be used once.</strong> Save them in a secure place now.
                  </p>
                </div>

                <div className="recovery-codes-grid">
                  {freshRecoveryCodes.map((code, idx) => (
                    <div key={idx} className="recovery-code-pill">
                      <span className="code-index">#{idx + 1}</span>
                      <code className="code-text">{code}</code>
                    </div>
                  ))}
                </div>

                <div className="recovery-codes-actions">
                  <button
                    type="button"
                    className="btn-copy-codes"
                    onClick={() => {
                      const text = freshRecoveryCodes.join('\n');
                      navigator.clipboard.writeText(text);
                      setCopiedCodes(true);
                      setTimeout(() => setCopiedCodes(false), 2000);
                    }}
                  >
                    {copiedCodes ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedCodes ? 'Codes Copied!' : 'Copy All Codes'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-done-codes"
                    onClick={() => {
                      setTwoFactorMode('idle');
                      setFreshRecoveryCodes([]);
                    }}
                  >
                    <span>I've Safely Stored My Codes</span>
                  </button>
                </div>
              </div>
            )}

            {/* STATE 4: 2FA Enabled Management */}
            {twoFactorInfo.enabled && twoFactorMode === 'idle' && (
              <div className="two-factor-enabled-card">
                <div className="enabled-meta-row">
                  <div className="enabled-meta-item">
                    <span className="enabled-meta-label">Protection Status</span>
                    <span className="enabled-meta-value positive">Active & Enforced</span>
                  </div>
                  {twoFactorInfo.enabledAt && (
                    <div className="enabled-meta-item">
                      <span className="enabled-meta-label">Activated</span>
                      <span className="enabled-meta-value">
                        {new Date(twoFactorInfo.enabledAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  )}
                  <div className="enabled-meta-item">
                    <span className="enabled-meta-label">Backup Codes</span>
                    <span className="enabled-meta-value">
                      {twoFactorInfo.remainingRecoveryCodes} available
                    </span>
                  </div>
                </div>

                <div className="enabled-actions-row">
                  <button
                    type="button"
                    className="btn-manage-recovery"
                    onClick={() => {
                      setTwoFactorMode('regenerate');
                      setRegenError('');
                      setRegenPassword('');
                    }}
                  >
                    <RefreshCw size={14} />
                    <span>Regenerate Recovery Codes</span>
                  </button>

                  <button
                    type="button"
                    className="btn-disable-2fa-trigger"
                    onClick={() => {
                      setTwoFactorMode('disable');
                      setDisableError('');
                      setDisablePassword('');
                      setDisableCode('');
                    }}
                  >
                    <span>Disable 2FA</span>
                  </button>
                </div>
              </div>
            )}

            {/* STATE 5: Disable 2FA Form */}
            {twoFactorMode === 'disable' && (
              <div className="two-factor-disable-box">
                <div className="disable-box-header">
                  <AlertTriangle size={16} color="#BD3D2D" />
                  <h4>Disable Two-Factor Authentication</h4>
                </div>
                <p className="disable-box-desc">
                  To turn off two-factor authentication, confirm your current password and provide a valid code from your authenticator app or recovery codes.
                </p>

                {disableError && (
                  <div className="settings-alert-error" role="alert" style={{ marginBottom: '12px' }}>
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{disableError}</span>
                  </div>
                )}

                <form onSubmit={handleDisable2FA} className="disable-form" noValidate>
                  <div className="password-field-group">
                    <label htmlFor="disable-password" className="field-label-text">
                      Current Password
                    </label>
                    <input
                      id="disable-password"
                      type="password"
                      value={disablePassword}
                      onChange={(e) => {
                        setDisablePassword(e.target.value);
                        if (disableError) setDisableError('');
                      }}
                      placeholder="Enter current password"
                      className="password-input"
                      disabled={isDisabling2fa}
                      required
                    />
                  </div>

                  <div className="password-field-group">
                    <label htmlFor="disable-code" className="field-label-text">
                      6-Digit Authenticator Code or Recovery Code
                    </label>
                    <input
                      id="disable-code"
                      type="text"
                      value={disableCode}
                      onChange={(e) => {
                        setDisableCode(e.target.value);
                        if (disableError) setDisableError('');
                      }}
                      placeholder="123456 or XXXX-XXXX"
                      className="password-input"
                      disabled={isDisabling2fa}
                      required
                    />
                  </div>

                  <div className="disable-actions-row">
                    <button
                      type="submit"
                      className="btn-confirm-disable"
                      disabled={isDisabling2fa || !disablePassword || !disableCode.trim()}
                    >
                      {isDisabling2fa ? (
                        <>
                          <RotateCw size={14} className="spin-icon" />
                          <span>Disabling...</span>
                        </>
                      ) : (
                        <span>Confirm Disable 2FA</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn-cancel-edit"
                      onClick={() => {
                        setTwoFactorMode('idle');
                        setDisableError('');
                        setDisablePassword('');
                        setDisableCode('');
                      }}
                      disabled={isDisabling2fa}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STATE 6: Regenerate Recovery Codes Form */}
            {twoFactorMode === 'regenerate' && (
              <div className="two-factor-disable-box">
                <div className="disable-box-header">
                  <KeyRound size={16} color="var(--forest-primary)" />
                  <h4>Regenerate Backup Recovery Codes</h4>
                </div>
                <p className="disable-box-desc">
                  Regenerating recovery codes will invalidate all previously created backup codes. Enter your current password to continue.
                </p>

                {regenError && (
                  <div className="settings-alert-error" role="alert" style={{ marginBottom: '12px' }}>
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{regenError}</span>
                  </div>
                )}

                <form onSubmit={handleRegenerateCodes} className="disable-form" noValidate>
                  <div className="password-field-group">
                    <label htmlFor="regen-password" className="field-label-text">
                      Current Password
                    </label>
                    <input
                      id="regen-password"
                      type="password"
                      value={regenPassword}
                      onChange={(e) => {
                        setRegenPassword(e.target.value);
                        if (regenError) setRegenError('');
                      }}
                      placeholder="Enter current password"
                      className="password-input"
                      disabled={isRegenerating}
                      required
                    />
                  </div>

                  <div className="disable-actions-row">
                    <button
                      type="submit"
                      className="btn-save-name"
                      disabled={isRegenerating || !regenPassword}
                    >
                      {isRegenerating ? (
                        <>
                          <RotateCw size={14} className="spin-icon" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw size={14} />
                          <span>Generate New Codes</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn-cancel-edit"
                      onClick={() => {
                        setTwoFactorMode('idle');
                        setRegenError('');
                        setRegenPassword('');
                      }}
                      disabled={isRegenerating}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Notifications Card */}
        <div className="settings-card notification-settings-card">
          <div className="settings-card-header">
            <BellRing size={18} color="var(--forest-primary)" />
            <h2 className="settings-card-title">Notifications</h2>
          </div>


          {notifyNotice && (
            <div className="settings-alert-success" role="status" style={{ marginBottom: '18px' }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{notifyNotice}</span>
            </div>
          )}

          {notifyError && (
            <div className="settings-alert-error" role="alert" style={{ marginBottom: '18px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{notifyError}</span>
            </div>
          )}

          {/* Setting Block 1: Push Notifications */}
          <div className="notification-setting-block push-notification-block">
            <div className="notification-setting-header">
              <div className="notification-setting-info">
                <h3 className="notification-setting-title">Push notifications</h3>
                <p className="notification-setting-desc">
                  Get reminders on your device, even when Sukham isn't open.
                </p>
              </div>

              {/* Status Display */}
              <div className="notification-status-container">
                {isSubscribed ? (
                  <span className="notification-status-badge status-badge-enabled">
                    Notifications are enabled on this device.
                  </span>
                ) : permission === 'denied' ? (
                  <span className="notification-status-badge status-badge-denied">
                    Notifications are blocked in your browser settings.
                  </span>
                ) : !isSupported ? (
                  <span className="notification-status-badge status-badge-unsupported">
                    Not supported on this browser
                  </span>
                ) : (
                  <div className="notification-status-group">
                    <span className="notification-status-badge status-badge-disabled">
                      Notifications are turned off on this device.
                    </span>
                    <span className="notification-available-tag">
                      Ready to enable
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Permission Denied Guide */}
            {permission === 'denied' && (
              <div className="notification-permission-notice">
                <AlertCircle size={16} className="notice-icon" />
                <p>
                  Notifications need to be allowed in your browser settings. Click the lock or settings icon near your address bar and change Notifications to "Allow", then refresh.
                </p>
              </div>
            )}

            {/* Enable / Turn Off Button */}
            {isSupported && permission !== 'denied' && (
              <div className="notification-button-wrapper">
                <button
                  type="button"
                  className={isSubscribed ? 'btn-secondary btn-push-toggle' : 'btn-save-name btn-push-toggle'}
                  onClick={handleTogglePush}
                  disabled={isSubscribing}
                >
                  {isSubscribing ? (
                    <>
                      <RotateCw size={14} className="spin-icon" />
                      <span>Updating...</span>
                    </>
                  ) : isSubscribed ? (
                    <span>Turn Off Notifications</span>
                  ) : (
                    <span>Enable Notifications</span>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="notification-divider" />

          {/* Setting Block 2: Task Reminders */}
          <div className="notification-setting-row">
            <div className="notification-setting-info">
              <h3 className="notification-setting-title">Task reminders</h3>
              <p className="notification-setting-desc">
                Get a gentle reminder when it's time to work on a task.
              </p>
            </div>
            <label className="notification-toggle-wrapper">
              <input
                type="checkbox"
                checked={preferences?.taskReminders ?? true}
                onChange={(e) => handleUpdatePreference('taskReminders', e.target.checked)}
                className="notification-toggle-input"
                aria-label="Toggle task reminders"
              />
              <span className="notification-toggle-slider"></span>
            </label>
          </div>

          <div className="notification-divider" />

          {/* Setting Block 3: Due Date Reminders */}
          <div className="notification-setting-row">
            <div className="notification-setting-info">
              <h3 className="notification-setting-title">Due date reminders</h3>
              <p className="notification-setting-desc">
                We'll remind you when a task is due, so nothing slips through the cracks.
              </p>
            </div>
            <label className="notification-toggle-wrapper">
              <input
                type="checkbox"
                checked={preferences?.dueDateReminders ?? true}
                onChange={(e) => handleUpdatePreference('dueDateReminders', e.target.checked)}
                className="notification-toggle-input"
                aria-label="Toggle due date reminders"
              />
              <span className="notification-toggle-slider"></span>
            </label>
          </div>

          <div className="notification-divider" />

          {/* Setting Block 4: Quiet Hours */}
          <div className="notification-quiet-block">
            <div className="notification-setting-row" style={{ padding: 0 }}>
              <div className="notification-setting-info">
                <h3 className="notification-setting-title">Quiet hours</h3>
                <p className="notification-setting-desc">
                  Take some time to rest. Notifications will be paused during your quiet hours.
                </p>
              </div>
              <label className="notification-toggle-wrapper">
                <input
                  type="checkbox"
                  checked={preferences?.quietHours?.enabled ?? false}
                  onChange={(e) => handleUpdateQuietHours('enabled', e.target.checked)}
                  className="notification-toggle-input"
                  aria-label="Toggle quiet hours"
                />
                <span className="notification-toggle-slider"></span>
              </label>
            </div>

            {preferences?.quietHours?.enabled && (
              <div className="quiet-hours-controls">
                <div className="quiet-time-field">
                  <label htmlFor="quiet-start" className="quiet-field-label">From</label>
                  <input
                    id="quiet-start"
                    type="time"
                    value={preferences?.quietHours?.start || '22:00'}
                    onChange={(e) => handleUpdateQuietHours('start', e.target.value)}
                    className="password-input quiet-time-input"
                  />
                </div>
                <span className="quiet-time-separator">to</span>
                <div className="quiet-time-field">
                  <label htmlFor="quiet-end" className="quiet-field-label">To</label>
                  <input
                    id="quiet-end"
                    type="time"
                    value={preferences?.quietHours?.end || '07:00'}
                    onChange={(e) => handleUpdateQuietHours('end', e.target.value)}
                    className="password-input quiet-time-input"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="notification-divider" />

          {/* Setting Block 5: Test Notification Action */}
          <div className="notification-setting-row notification-test-row">
            <div className="notification-setting-info">
              <h3 className="notification-setting-title">Test notification</h3>
              <p className="notification-setting-desc">
                Send a quick test alert to make sure push notifications are working smoothly on your device.
              </p>
            </div>
            <div className="notification-test-wrapper">
              <button
                type="button"
                className="btn-secondary btn-test-notification"
                onClick={handleSendTestNotification}
                disabled={isSendingTest || !isSubscribed}
                title={!isSubscribed ? 'Enable notifications above to test' : 'Send test notification'}
              >
                <Send size={14} />
                <span>{isSendingTest ? 'Sending...' : 'Send Test Notification'}</span>
              </button>
              {!isSubscribed && (
                <span className="notification-test-hint">
                  Enable notifications above to test
                </span>
              )}
            </div>
          </div>

          {/* Registered Devices */}
          {devices && devices.length > 0 && (
            <>
              <div className="notification-divider" />
              <div className="notification-devices-section">
                <h4 className="notification-devices-title">
                  Connected Devices ({devices.length})
                </h4>
                <ul className="notification-devices-list">
                  {devices.map((dev) => (
                    <li key={dev._id} className="notification-device-item">
                      <div className="device-item-left">
                        <Smartphone size={16} color="var(--forest-primary)" />
                        <div>
                          <strong className="device-name">{dev.deviceLabel || 'Browser Device'}</strong>
                          <span className="device-date">
                            Added {new Date(dev.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <div className="notification-divider" />

          {/* PWA App Installation Section */}
          <div className="pwa-install-section">
            <div className="pwa-section-header">
              <Download size={18} color="var(--forest-primary)" />
              <h3 className="pwa-section-title">Sukham App (PWA)</h3>
            </div>
            <p className="notification-setting-desc" style={{ marginBottom: '16px' }}>
              Install Sukham on your device for quick home screen access, offline support, and native app notifications.
            </p>

            {isStandalone ? (
              <div className="settings-alert-success" style={{ marginBottom: 0 }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>Sukham is currently running as an installed application!</span>
              </div>
            ) : installPrompt ? (
              <button
                type="button"
                className="btn-save-name btn-install-app"
                onClick={handleInstallPWA}
              >
                <Download size={15} />
                <span>Install Sukham on this Device</span>
              </button>
            ) : isIOS ? (
              <div className="ios-install-box">
                <p><strong>To install on iOS (iPhone / iPad):</strong></p>
                <ol>
                  <li>Tap the <strong>Share</strong> button in Safari (square with up arrow).</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> to complete installation.</li>
                </ol>
              </div>
            ) : (
              <div className="pwa-info-pill">
                <Info size={14} style={{ flexShrink: 0 }} />
                <span>Use your browser's menu (⋮ or install icon) to install Sukham to your home screen or desktop.</span>
              </div>
            )}
          </div>
        </div>

        {/* Permanent Account Deletion Section at the Bottom */}
        <DeleteAccountSection />
      </div>
    </div>
  );
}

