import React from 'react';
import TaskItem from './TaskItem';
import EmptyState from './EmptyState';
import { RotateCw, AlertCircle } from 'lucide-react';

export default function TaskList({
  tasks = [],
  isLoading,
  isRetrying = false,
  error,
  onRetry,
  onToggleComplete,
  onEdit,
  onDelete,
  hasActiveFilters,
  onClearFilters,
  viewTitle = 'Tasks',
}) {
  if (isLoading && !isRetrying) {
    return (
      <div className="loading-box" role="status">
        <div className="spinner" />
        <p>Loading your space peacefully...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-alert" role="alert">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onRetry}
            disabled={isRetrying}
            id="retry-fetch-btn"
            aria-label="Retry loading tasks"
            style={{ padding: '4px 10px', fontSize: '12px', flexShrink: 0 }}
          >
            <RotateCw size={12} className={isRetrying ? 'spin-icon' : ''} />
            <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
          </button>
        )}
      </div>
    );
  }

  if (tasks.length === 0) {
    if (hasActiveFilters) {
      return (
        <EmptyState
          type="filtered"
          title="No Matching Tasks Found"
          description="None of your tasks match the current search query or active filter settings."
          actionLabel="Clear Filters"
          onAction={onClearFilters}
        />
      );
    }

    return (
      <EmptyState
        type="empty"
        title="A Fresh Beginning"
        description="There are no tasks in this view. Enjoy the calm moment or add a mindful action above."
      />
    );
  }

  return (
    <section className="task-list-panel" aria-label="Task list">
      <div className="task-list-header">
        <h2 className="task-list-title">
          {viewTitle} ({tasks.length})
        </h2>
      </div>

      <div className="task-list-items">
        {tasks.map((task) => (
          <TaskItem
            key={task._id}
            task={task}
            onToggleComplete={onToggleComplete}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </section>
  );
}
