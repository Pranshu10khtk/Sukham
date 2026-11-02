import React, { useMemo } from 'react';
import { Calendar, RotateCw, AlertCircle } from 'lucide-react';
import TaskForm from '../components/taskForm';
import TaskItem from '../components/TaskItem';
import EmptyState from '../components/EmptyState';
import { useTasks } from '../context/taskContext';
import { isUpcoming } from '../utils/taskHelpers';

export default function Upcoming() {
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

  // Tasks with future due dates, strictly excluding completed tasks, sorted chronologically
  const upcomingTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'completed' && t.dueDate && isUpcoming(t.dueDate))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [tasks]);

  return (
    <div className="view-page upcoming-view">
      {/* View Header */}
      <section className="view-header">
        <div className="view-title-group">
          <div className="view-icon-badge" style={{ backgroundColor: 'var(--bg-sage)', color: 'var(--forest-primary)' }}>
            <Calendar size={22} />
          </div>
          <div>
            <h1 className="view-title">Upcoming</h1>
            <p className="view-subtitle">Tasks scheduled for future days, ordered by deadline</p>
          </div>
        </div>

        <div className="view-count-badge">
          <span>{upcomingTasks.length} upcoming</span>
        </div>
      </section>

      {/* Quick Task Creation Form */}
      <TaskForm defaultCategory="Personal" />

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
      {!isLoading && !error && upcomingTasks.length === 0 && (
        <EmptyState
          type="empty"
          title="No Upcoming Tasks"
          description="There are no future deadlines scheduled. Enjoy the open space ahead or add an upcoming action above."
        />
      )}

      {/* Upcoming Task List */}
      {!isLoading && !error && upcomingTasks.length > 0 && (
        <section className="task-list-panel" aria-label="Upcoming tasks list">
          <div className="task-list-header">
            <h2 className="task-list-title">Future Intentions ({upcomingTasks.length})</h2>
          </div>
          <div className="task-list-items">
            {upcomingTasks.map((task) => (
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
