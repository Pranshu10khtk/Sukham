import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellOff, CheckCheck, Trash2, Clock, Check, Settings, AlertCircle, Sparkles } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';

function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    removeNotification,
    refreshNotifications,
    isSubscribed,
    permission,
  } = useNotifications();

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState) {
      refreshNotifications();
    }
  };

  const handleItemClick = (notification) => {
    if (!notification.read) {
      markAsRead(notification._id);
    }
    setIsOpen(false);
    if (notification.task) {
      navigate('/dashboard/tasks');
    }
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <button
        type="button"
        className={`notification-bell-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown-menu" role="dialog" aria-label="Notifications Panel">
          <div className="notification-dropdown-header">
            <div className="notification-header-title">
              <h4>Notifications</h4>
              {unreadCount > 0 && <span className="notification-header-badge">{unreadCount} new</span>}
            </div>
            <div className="notification-header-actions">
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="btn-mark-all-read"
                  onClick={markAllAsRead}
                  title="Mark all as read"
                >
                  <CheckCheck size={14} />
                  <span>Read all</span>
                </button>
              )}
              <button
                type="button"
                className="btn-header-settings-link"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/dashboard/settings');
                }}
                title="Notification Settings"
              >
                <Settings size={14} />
              </button>
            </div>
          </div>

          <div className="notification-dropdown-body">
            {loading && notifications.length === 0 ? (
              <div className="notification-empty-state">
                <div className="notification-loading-spinner" />
                <p>Checking for mindful updates...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty-state">
                <BellOff size={28} className="empty-bell-icon" />
                <p className="empty-title">All caught up</p>
                <p className="empty-subtext">You have no new notifications right now.</p>
              </div>
            ) : (
              <ul className="notification-list">
                {notifications.map((item) => (
                  <li
                    key={item._id}
                    className={`notification-item ${!item.read ? 'unread' : 'read'}`}
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="notification-item-icon">
                      {item.type === 'task_reminder' ? (
                        <Clock size={16} />
                      ) : item.type === 'due_date' ? (
                        <AlertCircle size={16} />
                      ) : (
                        <Sparkles size={16} />
                      )}
                    </div>

                    <div className="notification-item-content">
                      <div className="notification-item-top">
                        <span className="notification-item-title">{item.title}</span>
                        <span className="notification-item-time">{formatRelativeTime(item.createdAt)}</span>
                      </div>
                      <p className="notification-item-message">{item.message}</p>
                    </div>

                    <div className="notification-item-actions" onClick={(e) => e.stopPropagation()}>
                      {!item.read && (
                        <button
                          type="button"
                          className="btn-item-mark-read"
                          onClick={() => markAsRead(item._id)}
                          title="Mark as read"
                        >
                          <Check size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-item-delete"
                        onClick={() => removeNotification(item._id)}
                        title="Delete notification"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {(!isSubscribed || permission !== 'granted') && (
            <div className="notification-dropdown-footer">
              <p>
                Stay connected even when closed.{' '}
                <button
                  type="button"
                  className="link-enable-push"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/dashboard/settings');
                  }}
                >
                  Enable Push
                </button>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
