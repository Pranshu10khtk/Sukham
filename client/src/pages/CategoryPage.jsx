import React, { useState, useMemo } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Tag, RotateCw, AlertCircle, Flag } from 'lucide-react';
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

  // Priority filtering state
  const [selectedPriority, setSelectedPriority] = useState('all'); // 'all' | 'high' | 'medium' | 'low'

  // Active tasks in this category
  const activeCategoryTasks = useMemo(() => {
    if (!categoryTitle) return [];
    return tasks
      .filter((t) => t.category === categoryTitle && t.status !== 'completed')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [tasks, categoryTitle]);

  // Priority counts for active tasks in this category
  const priorityCounts = useMemo(() => {
    const counts = { high: 0, medium: 0, low: 0, total: activeCategoryTasks.length };
    activeCategoryTasks.forEach((t) => {
      const p = (t.priority || 'medium').toLowerCase();
      if (counts[p] !== undefined) counts[p]++;
    });
    return counts;
  }, [activeCategoryTasks]);

  // Tasks grouped by priority
  const highTasks = useMemo(
    () => activeCategoryTasks.filter((t) => (t.priority || 'medium').toLowerCase() === 'high'),
    [activeCategoryTasks]
  );
  const mediumTasks = useMemo(
    () => activeCategoryTasks.filter((t) => (t.priority || 'medium').toLowerCase() === 'medium'),
    [activeCategoryTasks]
  );
  const lowTasks = useMemo(
    () => activeCategoryTasks.filter((t) => (t.priority || 'medium').toLowerCase() === 'low'),
    [activeCategoryTasks]
  );

  // Active tasks visible based on selected priority filter
  const visibleTasks = useMemo(() => {
    if (selectedPriority === 'all') return activeCategoryTasks;
    return activeCategoryTasks.filter(
      (t) => (t.priority || 'medium').toLowerCase() === selectedPriority
    );
  }, [activeCategoryTasks, selectedPriority]);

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
          </div>
        </div>

        <div className="view-count-badge">
          <span>{activeCategoryTasks.length} active</span>
        </div>
      </section>

      {/* Quick Task Creation Form - Pre-defaults to current category */}
      <TaskForm defaultCategory={categoryTitle} />

      {/* Priority Section */}
      {!isLoading && !error && activeCategoryTasks.length > 0 && (
        <section className="category-priority-section" aria-label="Priority focus and filtering">
          <div className="category-priority-header">
            <div className="priority-header-left">
              <Flag size={15} color="var(--forest-primary)" />
              <span className="priority-section-title">Priority Focus</span>
            </div>
            <span className="priority-section-hint">High, medium & low priorities</span>
          </div>

          <div className="category-priority-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={selectedPriority === 'all'}
              className={`priority-tab-btn ${selectedPriority === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedPriority('all')}
            >
              <span>All Priorities</span>
              <span className="priority-tab-count">{priorityCounts.total}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedPriority === 'high'}
              className={`priority-tab-btn priority-high ${selectedPriority === 'high' ? 'active' : ''}`}
              onClick={() => setSelectedPriority('high')}
            >
              <span className="priority-tab-dot high" />
              <span>High Priority</span>
              <span className="priority-tab-count">{priorityCounts.high}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedPriority === 'medium'}
              className={`priority-tab-btn priority-medium ${selectedPriority === 'medium' ? 'active' : ''}`}
              onClick={() => setSelectedPriority('medium')}
            >
              <span className="priority-tab-dot medium" />
              <span>Medium Priority</span>
              <span className="priority-tab-count">{priorityCounts.medium}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedPriority === 'low'}
              className={`priority-tab-btn priority-low ${selectedPriority === 'low' ? 'active' : ''}`}
              onClick={() => setSelectedPriority('low')}
            >
              <span className="priority-tab-dot low" />
              <span>Low Priority</span>
              <span className="priority-tab-count">{priorityCounts.low}</span>
            </button>
          </div>
        </section>
      )}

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
          description=""
        />
      )}

      {/* Active Tasks in Category */}
      {!isLoading && !error && activeCategoryTasks.length > 0 && (
        <section className="task-list-panel" aria-label={`${categoryTitle} tasks list`}>
          <div className="task-list-header">
            <h2 className="task-list-title">
              {categoryTitle} Tasks ({selectedPriority === 'all' ? activeCategoryTasks.length : visibleTasks.length})
            </h2>
          </div>

          {selectedPriority === 'all' ? (
            <div className="category-priority-groups">
              {/* High Priority Group */}
              {highTasks.length > 0 && (
                <div className="priority-task-group">
                  <div className="priority-group-header high">
                    <span className="priority-group-dot high" />
                    <span className="priority-group-title">High Priority ({highTasks.length})</span>
                  </div>
                  <div className="task-list-items">
                    {highTasks.map((task) => (
                      <TaskItem
                        key={task._id}
                        task={task}
                        onToggleComplete={toggleComplete}
                        onEdit={openEditModal}
                        onDelete={deleteTask}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Medium Priority Group */}
              {mediumTasks.length > 0 && (
                <div className="priority-task-group">
                  <div className="priority-group-header medium">
                    <span className="priority-group-dot medium" />
                    <span className="priority-group-title">Medium Priority ({mediumTasks.length})</span>
                  </div>
                  <div className="task-list-items">
                    {mediumTasks.map((task) => (
                      <TaskItem
                        key={task._id}
                        task={task}
                        onToggleComplete={toggleComplete}
                        onEdit={openEditModal}
                        onDelete={deleteTask}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Low Priority Group */}
              {lowTasks.length > 0 && (
                <div className="priority-task-group">
                  <div className="priority-group-header low">
                    <span className="priority-group-dot low" />
                    <span className="priority-group-title">Low Priority ({lowTasks.length})</span>
                  </div>
                  <div className="task-list-items">
                    {lowTasks.map((task) => (
                      <TaskItem
                        key={task._id}
                        task={task}
                        onToggleComplete={toggleComplete}
                        onEdit={openEditModal}
                        onDelete={deleteTask}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : visibleTasks.length > 0 ? (
            <div className="priority-task-group">
              <div className={`priority-group-header ${selectedPriority}`}>
                <span className={`priority-group-dot ${selectedPriority}`} />
                <span className="priority-group-title">
                  {selectedPriority.charAt(0).toUpperCase() + selectedPriority.slice(1)} Priority ({visibleTasks.length})
                </span>
              </div>
              <div className="task-list-items">
                {visibleTasks.map((task) => (
                  <TaskItem
                    key={task._id}
                    task={task}
                    onToggleComplete={toggleComplete}
                    onEdit={openEditModal}
                    onDelete={deleteTask}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="priority-empty-state">
              <p>No {selectedPriority} priority tasks in {categoryTitle}.</p>
              <button
                type="button"
                className="btn-reset-priority"
                onClick={() => setSelectedPriority('all')}
              >
                Show All Priorities
              </button>
            </div>
          )}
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
