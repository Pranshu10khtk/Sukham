import React from 'react';
import { Calendar, Menu, Sparkles, CheckCircle2 } from 'lucide-react';
import { getCurrentDateFormatted } from '../utils/taskHelpers';

export default function Header({ onToggleSidebar, serverStatus = 'connected' }) {
  const currentDate = getCurrentDateFormatted();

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
      </div>

      <div className="header-right">
        <div
          className={`status-pill ${serverStatus === 'error' || serverStatus === 'disconnected' ? 'offline' : serverStatus === 'connecting' ? 'pending' : ''}`}
          title={serverStatus === 'connected' ? 'Backend API and MongoDB active' : 'Backend connection issue'}
        >
          <span
            className={`status-indicator-dot ${serverStatus === 'error' || serverStatus === 'disconnected' ? 'offline' : serverStatus === 'connecting' ? 'pending' : ''}`}
          />
          <span>
            {serverStatus === 'connected'
              ? 'Local Engine Active'
              : serverStatus === 'connecting'
              ? 'Connecting...'
              : 'Backend Offline'}
          </span>
        </div>
      </div>
    </header>
  );
}
