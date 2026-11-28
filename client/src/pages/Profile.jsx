import React, { useState } from 'react';
import {
  UserRound,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Pencil,
  Check,
  Mail,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { updateProfile as updateProfileService } from '../services/authService';
import DeleteAccountSection from '../components/DeleteAccountSection';

export default function Profile() {
  const { user, setUser } = useAuth();

  // Profile Edit state
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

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
      setProfileError('Name must be 60 characters or fewer.');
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

  const formattedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Recently';

  return (
    <div className="view-page profile-view">
      {/* Header */}
      <section className="view-header">
        <div className="view-title-group">
          <div
            className="view-icon-badge"
            style={{ backgroundColor: 'var(--bg-sage)', color: 'var(--forest-primary)' }}
          >
            <UserRound size={22} />
          </div>
          <div>
            <h1 className="view-title">Profile</h1>
            <p className="view-subtitle">Manage your personal details and account information.</p>
          </div>
        </div>
      </section>

      {/* Main Page Container */}
      <div className="settings-grid">
        {/* Profile Information Card */}
        <div className="settings-card profile-info-card">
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
                    <label htmlFor="profile-edit-name-input" className="field-label-text">
                      Full Name
                    </label>
                    <span className="field-hint-text">Max 60 characters</span>
                  </div>
                  <input
                    id="profile-edit-name-input"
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
                    title="Edit Name"
                    aria-label="Edit Name"
                  >
                    <Pencil size={13} />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            </div>

            <div className="settings-field">
              <span className="field-label">Email Address</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={14} color="var(--text-light)" />
                <span className="field-value">{user?.email || '—'}</span>
              </div>
            </div>

            <div className="settings-field">
              <span className="field-label">Account Plan</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={14} color="var(--forest-primary)" />
                <span className="field-value" style={{ fontWeight: 600 }}>Mindful Traveler</span>
              </div>
            </div>

            <div className="settings-field">
              <span className="field-label">Member Since</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={14} color="var(--text-light)" />
                <span className="field-value">{formattedDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Permanent Account Deletion Section at the Bottom */}
        <DeleteAccountSection />
      </div>
    </div>
  );
}
