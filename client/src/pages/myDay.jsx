import React, { useMemo } from 'react';
import { Sun, CheckCircle, RotateCw, AlertCircle } from 'lucide-react';
import TaskForm from '../components/taskForm';
import TaskItem from '../components/TaskItem';
import EmptyState from '../components/EmptyState';
import { useTasks } from '../context/taskContext';
import { isToday, isOverdue, getCurrentDateFormatted } from '../utils/taskHelpers';

export default function MyDay() {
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

  const formattedDate = getCurrentDateFormatted();

  // Tasks relevant to My Day (active: due today, overdue, or created today with no due date)
  const activeTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (t.status === 'completed') return false;
        if (!t.dueDate) return isToday(t.createdAt);
        return isToday(t.dueDate) || isOverdue(t.dueDate);
      })
      .sort((a, b) => {
        // Overdue tasks float to the top so they are never silently hidden
        const aOverdue = a.dueDate && isOverdue(a.dueDate);
        const bOverdue = b.dueDate && isOverdue(b.dueDate);
        if (aOverdue && !bOverdue) return -1;
        if (!aOverdue && bOverdue) return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [tasks]);

  // Tasks completed today
  const completedToday = useMemo(() => {
    return tasks.filter(
      (t) => t.status === 'completed' && t.completedAt && isToday(t.completedAt)
    );
  }, [tasks]);

  const totalToday = activeTasks.length + completedToday.length;

  return (
    <div className="view-page my-day-view">
      {/* View Header with Date & Progress */}
      <section className="view-header">
        <div className="view-title-group">
          <div className="view-icon-badge" style={{ backgroundColor: '#FEF6EB', color: '#A16A1E' }}>
            <Sun size={22} />
          </div>
          <div>
            <h1 className="view-title">My Day</h1>
            <p className="view-subtitle">{formattedDate} • Focus on today's intentions</p>
          </div>
        </div>

        {totalToday > 0 && (
          <div className="completion-pill" title="Tasks completed today">
            <CheckCircle size={15} color="var(--forest-primary)" />
            <span>
              {completedToday.length} of {totalToday} completed today
            </span>
          </div>
        )}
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
      {!isLoading && !error && activeTasks.length === 0 && completedToday.length === 0 && (
        <EmptyState
          type="empty"
          title="All Clear For Today"
          description="You have no tasks due today. Enjoy the calm moment or add a mindful action above."
        />
      )}

      {/* Active Tasks List */}
      {!isLoading && !error && activeTasks.length > 0 && (
        <section className="task-list-panel" aria-label="Today's active tasks">
          <div className="task-list-header">
            <h2 className="task-list-title">Today's Focus ({activeTasks.length})</h2>
          </div>
          <div className="task-list-items">
            {activeTasks.map((task) => (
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

      {/* Completed Today Section */}
      {!isLoading && !error && completedToday.length > 0 && (
        <section className="task-list-panel completed-section" aria-label="Tasks completed today">
          <div className="task-list-header">
            <h2 className="task-list-title" style={{ color: 'var(--text-muted)' }}>
              Completed Today ({completedToday.length})
            </h2>
          </div>
          <div className="task-list-items">
            {completedToday.map((task) => (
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
