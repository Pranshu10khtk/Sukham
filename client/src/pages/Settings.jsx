import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  UserRound,
  Shield,
  LogOut,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [calmSounds, setCalmSounds] = useState(true);
  const [gentleQuotes, setGentleQuotes] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSavePreferences = (e) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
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
            <p className="view-subtitle">
              Manage your personal mindful workspace and preferences.
            </p>
          </div>
        </div>
      </section>

      {savedNotice && (
        <div className="success-banner" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} />
            <span>Preferences saved peacefully.</span>
          </div>
        </div>
      )}

      <div className="settings-grid">
        {/* Profile Card */}
        <div className="settings-card">
          <div className="settings-card-header">
            <UserRound size={18} color="var(--forest-primary)" />
            <h2 className="settings-card-title">Profile Information</h2>
          </div>

          <div className="settings-avatar-management-row">
            <div className="settings-avatar-circle">
              <UserRound size={28} />
            </div>
            <div className="settings-avatar-meta">
              <span className="settings-avatar-name">{user?.name || 'Sukham Traveler'}</span>
              <span className="settings-avatar-email">{user?.email || 'user@sukham.local'}</span>
            </div>
          </div>

          <div className="settings-field-group">
            <div className="settings-field">
              <span className="field-label">Full Name</span>
              <span className="field-value">{user?.name || 'Sukham Traveler'}</span>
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

        {/* Mindful Experience Settings */}
        <div className="settings-card">
          <div className="settings-card-header">
            <Sparkles size={18} color="#A16A1E" />
            <h2 className="settings-card-title">Mindful Experience</h2>
          </div>

          <form onSubmit={handleSavePreferences} className="settings-form">
            <div className="preference-toggle-item">
              <div>
                <span className="toggle-label">Gentle Affirmations</span>
                <p className="toggle-description">
                  Display daily mindfulness reminders and peaceful quotes in your dashboard.
                </p>
              </div>
              <input
                type="checkbox"
                checked={gentleQuotes}
                onChange={(e) => setGentleQuotes(e.target.checked)}
                className="toggle-checkbox"
              />
            </div>

            <div className="preference-toggle-item">
              <div>
                <span className="toggle-label">Calming Audio Feedback</span>
                <p className="toggle-description">
                  Play a serene chime when completing mindful milestones.
                </p>
              </div>
              <input
                type="checkbox"
                checked={calmSounds}
                onChange={(e) => setCalmSounds(e.target.checked)}
                className="toggle-checkbox"
              />
            </div>

            <button type="submit" className="btn-save-settings">
              Save Preferences
            </button>
          </form>
        </div>

        {/* Security & Session */}
        <div className="settings-card">
          <div className="settings-card-header">
            <Shield size={18} color="var(--forest-primary)" />
            <h2 className="settings-card-title">Security & Session</h2>
          </div>

          <div className="security-info-box">
            <p>
              Your session is securely protected using JSON Web Tokens (JWT) and encrypted database records.
            </p>
          </div>

          <div className="logout-action-box">
            <button
              type="button"
              className="btn-logout"
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>Sign Out of Sukham</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

