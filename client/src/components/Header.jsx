import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Menu, UserRound } from 'lucide-react';
import { getCurrentDateFormatted } from '../utils/taskHelpers';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

export default function Header({ onToggleSidebar }) {
  const currentDate = getCurrentDateFormatted();
  const { user } = useAuth();

  return (
    <header className="sukham-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="header-date-badge">
          <Calendar size={15} color="var(--forest-primary)" />
          <span>{currentDate}</span>
        </div>

        {user && (
          <span className="header-user-greeting">
            Welcome, <strong>{user.name?.split(' ')[0] || user.name}</strong>
          </span>
        )}
      </div>

      <div className="header-right">
        <NotificationBell />
        <Link
          to="/dashboard/profile"
          className="header-profile-btn"
          title={user?.name ? `${user.name} — Profile` : 'Profile'}
          aria-label="Profile"
        >
          <UserRound size={18} />
        </Link>
      </div>
    </header>
  );
}
