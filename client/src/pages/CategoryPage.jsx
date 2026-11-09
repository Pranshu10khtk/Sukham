import React, { useMemo } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Tag, RotateCw, AlertCircle } from 'lucide-react';
import TaskForm from '../components/taskForm';
import TaskItem from '../components/TaskItem';
import EmptyState from '../components/EmptyState';
import { useTasks } from '../context/taskContext';

const VALID_CATEGORIES = {
  personal: { name: 'Personal', color: 'var(--cat-personal)' },
  study: { name: 'Study', color: 'var(--cat-study)' },
  work: { name: 'Work', color: 'var(--cat-work)' },
  health: { name: 'Health', color: 'var(--cat-health)' },
  other: { name: 'Other', color: 'var(--cat-other)' },
};

export default function CategoryPage() {
  const { categoryName } = useParams();
  const normalizedKey = (categoryName || '').toLowerCase();
  const categoryConfig = VALID_CATEGORIES[normalizedKey];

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

  const categoryTitle = categoryConfig?.name || '';

  // Active tasks in this category
  const activeCategoryTasks = useMemo(() => {
    if (!categoryTitle) return [];
    return tasks
      .filter((t) => t.category === categoryTitle && t.status !== 'completed')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [tasks, categoryTitle]);

  // Completed tasks in this category
  const completedCategoryTasks = useMemo(() => {
    if (!categoryTitle) return [];
    return tasks
      .filter((t) => t.category === categoryTitle && t.status === 'completed')
      .sort((a, b) => new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt));
  }, [tasks, categoryTitle]);

  // If unknown category, fallback to Personal
  if (!categoryConfig) {
    return <Navigate to="/categories/personal" replace />;
  }

  return (
    <div className="view-page category-view">
      {/* Category Header */}
      <section className="view-header">
        <div className="view-title-group">
          <div
            className="view-icon-badge"
            style={{ backgroundColor: 'var(--bg-sage-light)', color: categoryConfig.color }}
          >
            <Tag size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                className="category-dot"
                style={{ backgroundColor: categoryConfig.color, width: '10px', height: '10px' }}
              />
              <h1 className="view-title">{categoryTitle}</h1>
            </div>
            <p className="view-subtitle">Focused tasks and intentions for {categoryTitle}</p>
          </div>
        </div>

        <div className="view-count-badge">
          <span>{activeCategoryTasks.length} active</span>
        </div>
      </section>

      {/* Quick Task Creation Form - Pre-defaults to current category */}
      <TaskForm defaultCategory={categoryTitle} />

      {/* Loading state */}
      {isLoading && !isRetrying && (
        <div className="loading-box" role="status">
          <div className="spinner" />
          <p>Loading your {categoryTitle} space...</p>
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
      {!isLoading && !error && activeCategoryTasks.length === 0 && completedCategoryTasks.length === 0 && (
        <EmptyState
          type="empty"
          title={`No ${categoryTitle} Tasks`}
          description={`You have no tasks in ${categoryTitle}.`}
        />
      )}

      {/* Active Tasks in Category */}
      {!isLoading && !error && activeCategoryTasks.length > 0 && (
        <section className="task-list-panel" aria-label={`${categoryTitle} tasks list`}>
          <div className="task-list-header">
            <h2 className="task-list-title">
              {categoryTitle} Tasks ({activeCategoryTasks.length})
            </h2>
          </div>
          <div className="task-list-items">
            {activeCategoryTasks.map((task) => (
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

      {/* Completed Tasks in Category */}
      {!isLoading && !error && completedCategoryTasks.length > 0 && (
        <section className="task-list-panel completed-section" aria-label={`Completed ${categoryTitle} tasks`}>
          <div className="task-list-header">
            <h2 className="task-list-title" style={{ color: 'var(--text-muted)' }}>
              Completed in {categoryTitle} ({completedCategoryTasks.length})
            </h2>
          </div>
          <div className="task-list-items">
            {completedCategoryTasks.map((task) => (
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
