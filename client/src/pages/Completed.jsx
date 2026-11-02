import React, { useMemo } from 'react';
import { CheckCircle2, RotateCw, AlertCircle } from 'lucide-react';
import TaskItem from '../components/TaskItem';
import EmptyState from '../components/EmptyState';
import { useTasks } from '../context/taskContext';

export default function Completed() {
  const {
    tasks,
    isLoading,
    isRetrying,
    error,
    loadTasks,
    toggleComplete,
    openEditModal,
    deleteTask,
  } = useTasks();

  // Completed tasks sorted by completion time descending
  const completedTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status === 'completed')
      .sort((a, b) => new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt));
  }, [tasks]);

  return (
    <div className="view-page completed-view">
      {/* View Header */}
      <section className="view-header">
        <div className="view-title-group">
          <div className="view-icon-badge" style={{ backgroundColor: 'var(--bg-sage)', color: 'var(--forest-primary)' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <h1 className="view-title">Completed Tasks</h1>
            <p className="view-subtitle">Accomplished milestones. Uncheck any task to reopen it.</p>
          </div>
        </div>

        <div className="view-count-badge">
          <span>{completedTasks.length} completed</span>
        </div>
      </section>

      {/* Loading state */}
      {isLoading && !isRetrying && (
        <div className="loading-box" role="status">
          <div className="spinner" />
          <p>Loading your space peacefully...</p>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="error-alert" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => loadTasks(true)}
            disabled={isRetrying}
            id="retry-fetch-btn"
            aria-label="Retry loading tasks"
            style={{ padding: '4px 10px', fontSize: '12px', flexShrink: 0 }}
          >
            <RotateCw size={12} className={isRetrying ? 'spin-icon' : ''} />
            <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && completedTasks.length === 0 && (
        <EmptyState
          type="empty"
          title="No Completed Tasks Yet"
          description="As you check off your mindful intentions, they will be peacefully preserved here."
        />
      )}

      {/* Completed Tasks List */}
      {!isLoading && !error && completedTasks.length > 0 && (
        <section className="task-list-panel" aria-label="Completed tasks list">
          <div className="task-list-header">
            <h2 className="task-list-title">Milestones ({completedTasks.length})</h2>
          </div>
          <div className="task-list-items">
            {completedTasks.map((task) => (
              <TaskItem
                key={task._id}
                task={task}
                onToggleComplete={toggleComplete}
                onEdit={openEditModal}
                onDelete={deleteTask}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
