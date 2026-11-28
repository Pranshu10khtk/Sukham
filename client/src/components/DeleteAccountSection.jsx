import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, AlertCircle, Trash2, RotateCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteAccount as deleteAccountService } from '../services/authService';

export default function DeleteAccountSection() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleDelete = async () => {
    setIsDeletingAccount(true);
    setDeleteError('');
    try {
      await deleteAccountService();
      await logout();
      navigate('/');
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete account. Please try again.');
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="settings-card delete-account-card">
      <div className="danger-zone-section">
        <div className="danger-zone-header">
          <div className="warning-badge">
            <AlertTriangle size={15} color="#BD3D2D" />
            <span>Warning</span>
          </div>
          <h3 className="danger-zone-title">Delete Account</h3>
        </div>

        <p className="danger-zone-comment">
          Permanently delete your Sukham account and all associated data. Once deleted, all your tasks, personal categories, and mindful journey records will be immediately and irreversibly removed.
        </p>

        {deleteError && (
          <div className="settings-alert-error" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{deleteError}</span>
          </div>
        )}

        {!showDeleteConfirm ? (
          <div className="delete-action-row">
            <button
              type="button"
              className="btn-delete-account-trigger"
              onClick={() => setShowDeleteConfirm(true)}
              aria-label="Initiate permanent account deletion"
            >
              <Trash2 size={16} />
              <span>Delete Account</span>
            </button>
          </div>
        ) : (
          <div className="delete-confirm-box" role="alertdialog" aria-labelledby="delete-confirm-title">
            <div className="delete-confirm-message">
              <strong id="delete-confirm-title">Are you completely sure?</strong>
              <p>
                This will permanently delete your account, credentials, and tasks. You will be signed out immediately and this cannot be undone.
              </p>
            </div>
            <div className="delete-confirm-actions">
              <button
                type="button"
                className="btn-delete-confirm"
                onClick={handleDelete}
                disabled={isDeletingAccount}
              >
                {isDeletingAccount ? (
                  <>
                    <RotateCw size={14} className="spin-icon" />
                    <span>Deleting Account...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Yes, Delete My Account</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn-delete-cancel"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteError('');
                }}
                disabled={isDeletingAccount}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
