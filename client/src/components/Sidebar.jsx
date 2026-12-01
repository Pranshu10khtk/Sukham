import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Sun,
  Calendar,
  Layers,
  CheckCircle2,
  StickyNote,
  Tag,
  Settings,
  LogOut,
  X,
  UserRound,
} from 'lucide-react';
import SukhamLogo from './SukhamLogo';
import { useAuth } from '../context/AuthContext';
import { isToday, isUpcoming, isOverdue } from '../utils/taskHelpers';

const CATEGORIES = [
  { name: 'Personal', path: '/dashboard/categories/personal', color: 'var(--cat-personal)' },
  { name: 'Study', path: '/dashboard/categories/study', color: 'var(--cat-study)' },
  { name: 'Work', path: '/dashboard/categories/work', color: 'var(--cat-work)' },
  { name: 'Health', path: '/dashboard/categories/health', color: 'var(--cat-health)' },
  { name: 'Other', path: '/dashboard/categories/other', color: 'var(--cat-other)' },
];

export default function Sidebar({ tasks = [], isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Dynamic counts derived from active shared task list
  const myDayCount = tasks.filter(
    (t) => t.status !== 'completed' && (!t.dueDate ? isToday(t.createdAt) : (isToday(t.dueDate) || isOverdue(t.dueDate)))
  ).length;

  const upcomingCount = tasks.filter(
    (t) => t.status !== 'completed' && t.dueDate && isUpcoming(t.dueDate)
  ).length;

  const allCount = tasks.filter((t) => t.status !== 'completed').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;

  const getCategoryCount = (categoryName) =>
    tasks.filter((t) => t.status !== 'completed' && t.category === categoryName).length;

  const handleLogout = async () => {
    if (onClose) onClose();
    await logout();
    navigate('/login');
  };

  return (
    <>
      {isOpen && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 35 }}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sukham-sidebar ${isOpen ? 'mobile-open' : ''}`}>
        {/* Brand Header */}
        <div className="sidebar-brand">
          <Link
            to="/dashboard"
            className="brand-logo-link"
            onClick={onClose}
            aria-label="Sukham Dashboard"
          >
            <div className="brand-symbol" title="Sukham — Mindful Task Flow">
              <SukhamLogo size={32} variant="icon" />
            </div>
            <div className="brand-text-block">
              <span className="brand-title">Sukham</span>
              <span className="brand-tagline">Mindful Task Flow</span>
            </div>
          </Link>
          {isOpen && (
            <button
              type="button"
              className="btn-icon"
              style={{ marginLeft: 'auto' }}
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Primary Views */}
        <div className="sidebar-nav-group">
          <div className="sidebar-group-title">Views</div>

          <NavLink
            to="/dashboard"
            end
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <LayoutDashboard size={17} />
              <span>Dashboard</span>
            </div>
          </NavLink>

          <NavLink
            to="/dashboard/my-day"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <Sun size={17} />
              <span>My Day</span>
            </div>
            <span className="nav-item-count">{myDayCount}</span>
          </NavLink>

          <NavLink
            to="/dashboard/tasks"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <Layers size={17} />
              <span>All Tasks</span>
            </div>
            <span className="nav-item-count">{allCount}</span>
          </NavLink>

          <NavLink
            to="/dashboard/upcoming"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <Calendar size={17} />
              <span>Upcoming</span>
            </div>
            <span className="nav-item-count">{upcomingCount}</span>
          </NavLink>

          <NavLink
            to="/dashboard/completed"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <CheckCircle2 size={17} />
              <span>Completed</span>
            </div>
            <span className="nav-item-count">{completedCount}</span>
          </NavLink>

          <NavLink
            to="/dashboard/notes"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <StickyNote size={17} />
              <span>Notes</span>
            </div>
          </NavLink>
        </div>

        {/* Categories Quick Filter */}
        <div className="sidebar-nav-group">
          <div className="sidebar-group-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Categories</span>
            <Link to="/dashboard/categories" onClick={onClose} style={{ fontSize: '11px', textTransform: 'none', color: 'var(--forest-primary)', fontWeight: 600 }}>
              All
            </Link>
          </div>

          {CATEGORIES.map((cat) => {
            const count = getCategoryCount(cat.name);
            return (
              <NavLink
                key={cat.name}
                to={cat.path}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <div className="nav-item-left">
                  <span
                    className="category-dot"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span>{cat.name}</span>
                </div>
                <span className="nav-item-count">{count}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Account & Settings Group */}
        <div className="sidebar-nav-group" style={{ marginTop: 'auto' }}>
          <div className="sidebar-group-title">Preferences</div>

          <NavLink
            to="/dashboard/settings"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <Settings size={17} />
              <span>Settings</span>
            </div>
          </NavLink>

          {/* User profile card & Logout */}
          {user && (
            <div className="sidebar-user-block">
              <div className="user-info-row">
                <div className="user-avatar-circle">
                  <UserRound size={15} />
                </div>
                <div className="user-name-text">
                  <span className="user-name-label">{user.name || 'User'}</span>
                  <span className="user-email-label">{user.email || ''}</span>
                </div>
              </div>
              <button
                type="button"
                className="btn-sidebar-logout"
                onClick={handleLogout}
                title="Sign out peacefully"
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {/* Mindful Footer Note */}
        <div className="sidebar-footer">
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
          </p>
        </div>
      </aside>
    </>
  );
}
