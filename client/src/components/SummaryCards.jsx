import React from 'react';
import { Layers, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { calculateTaskStats } from '../utils/taskHelpers';

export default function SummaryCards({ tasks = [] }) {
  const stats = calculateTaskStats(tasks);

  return (
    <section className="summary-cards-grid" aria-label="Task metrics overview">
      {/* Total Tasks Card */}
      <div className="summary-card">
        <div className="summary-card-header">
          <span className="summary-card-label">Total Tasks</span>
          <div className="summary-card-icon" style={{ backgroundColor: 'var(--bg-sage-light)', color: 'var(--forest-primary)' }}>
            <Layers size={18} />
          </div>
        </div>
        <div className="summary-card-value">{stats.total}</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          {stats.completionPercentage}% overall completion
        </div>
        <div className="summary-progress-bar-bg">
          <div
            className="summary-progress-bar-fill"
            style={{ width: `${stats.completionPercentage}%` }}
          />
        </div>
      </div>

      {/* Pending Tasks Card */}
      <div className="summary-card">
        <div className="summary-card-header">
          <span className="summary-card-label">In Progress & Pending</span>
          <div className="summary-card-icon" style={{ backgroundColor: '#FEF6EB', color: '#A16A1E' }}>
            <Clock size={18} />
          </div>
        </div>
        <div className="summary-card-value">{stats.pending}</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Awaiting completion
        </div>
      </div>

      {/* Completed Tasks Card */}
      <div className="summary-card">
        <div className="summary-card-header">
          <span className="summary-card-label">Completed</span>
          <div className="summary-card-icon" style={{ backgroundColor: 'var(--bg-sage)', color: 'var(--forest-primary)' }}>
            <CheckCircle2 size={18} />
          </div>
        </div>
        <div className="summary-card-value">{stats.completed}</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Accomplished milestones
        </div>
      </div>

      {/* High Priority Tasks Card */}
      <div className="summary-card">
        <div className="summary-card-header">
          <span className="summary-card-label">High Priority</span>
          <div className="summary-card-icon" style={{ backgroundColor: 'var(--priority-high-bg)', color: 'var(--priority-high-text)' }}>
            <AlertTriangle size={18} />
          </div>
        </div>
        <div className="summary-card-value">{stats.highPriority}</div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Requires prompt focus
        </div>
      </div>
    </section>
  );
}
