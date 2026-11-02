import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Sun,
  Calendar,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react';
import SukhamLogo from './SukhamLogo';
import { isToday, isUpcoming, isOverdue } from '../utils/taskHelpers';

const CATEGORIES = [
  { name: 'Personal', path: '/categories/personal', color: 'var(--cat-personal)' },
  { name: 'Study', path: '/categories/study', color: 'var(--cat-study)' },
  { name: 'Work', path: '/categories/work', color: 'var(--cat-work)' },
  { name: 'Health', path: '/categories/health', color: 'var(--cat-health)' },
  { name: 'Other', path: '/categories/other', color: 'var(--cat-other)' },
];

export default function Sidebar({ tasks = [], isOpen, onClose }) {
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
            to="/my-day"
            className="brand-logo-link"
            onClick={onClose}
            aria-label="Sukham Home (My Day)"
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
            to="/my-day"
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
            to="/upcoming"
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
            to="/tasks"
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
            to="/completed"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <div className="nav-item-left">
              <CheckCircle2 size={17} />
              <span>Completed</span>
            </div>
            <span className="nav-item-count">{completedCount}</span>
          </NavLink>
        </div>

        {/* Categories Quick Filter */}
        <div className="sidebar-nav-group">
          <div className="sidebar-group-title">Categories</div>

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

        {/* Mindful Footer Note */}
        <div className="sidebar-footer">
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
            "Peace comes from within. Do not seek it without."
          </p>
        </div>
      </aside>
    </>
  );
}
