import React, { useState, useMemo } from 'react';
import { Layers, RotateCw, AlertCircle, Search, X } from 'lucide-react';
import TaskForm from '../components/taskForm';
import TaskItem from '../components/TaskItem';
import EmptyState from '../components/EmptyState';
import { useTasks } from '../context/taskContext';

const CATEGORIES = ['All', 'Personal', 'Study', 'Work', 'Health', 'Other'];

export default function AllTasks() {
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

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Active (non-completed) tasks matching category and search filter
  const filteredActiveTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'completed')
      .filter((t) => {
        if (selectedCategory !== 'All' && t.category !== selectedCategory) {
          return false;
        }
        if (searchQuery.trim() !== '') {
          const q = searchQuery.toLowerCase();
          const matchTitle = t.title?.toLowerCase().includes(q);
          const matchDesc = t.description?.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [tasks, selectedCategory, searchQuery]);

  return (
    <div className="view-page all-tasks-view">
      {/* View Header */}
      <section className="view-header">
        <div className="view-title-group">
          <div className="view-icon-badge" style={{ backgroundColor: 'var(--bg-sage-light)', color: 'var(--forest-primary)' }}>
            <Layers size={22} />
          </div>
          <div>
            <h1 className="view-title">All Tasks</h1>
            <p className="view-subtitle">Your entire task repository in one clear view</p>
          </div>
        </div>

        <div className="view-count-badge">
          <span>{filteredActiveTasks.length} active</span>
        </div>
      </section>

      {/* Quick Task Creation Form */}
      <TaskForm defaultCategory={selectedCategory !== 'All' ? selectedCategory : 'Personal'} />

      {/* Filter and Search Bar */}
      <div className="all-tasks-toolbar">
        {/* Category Pills */}
        <div className="category-filter-chips">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="search-box-inline">
          <Search size={15} className="search-icon-inside" />
          <input
            type="text"
            className="search-input-simple"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search all tasks"
          />
          {searchQuery && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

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
      {!isLoading && !error && filteredActiveTasks.length === 0 && (
        <EmptyState
          type={selectedCategory !== 'All' || searchQuery ? 'filtered' : 'empty'}
          title={selectedCategory !== 'All' || searchQuery ? 'No Matching Tasks' : 'No Active Tasks'}
          description={
            selectedCategory !== 'All' || searchQuery
              ? 'Try resetting your filter or search query to see your other intentions.'
              : 'You have no active tasks. Add a mindful action above to get started.'
          }
          actionLabel={selectedCategory !== 'All' || searchQuery ? 'Clear Filters' : undefined}
          onAction={() => {
            setSelectedCategory('All');
            setSearchQuery('');
          }}
        />
      )}

      {/* Task List */}
      {!isLoading && !error && filteredActiveTasks.length > 0 && (
        <section className="task-list-panel" aria-label="All active tasks list">
          <div className="task-list-header">
            <h2 className="task-list-title">
              {selectedCategory !== 'All' ? `${selectedCategory} Tasks` : 'Tasks'} ({filteredActiveTasks.length})
            </h2>
          </div>
          <div className="task-list-items">
            {filteredActiveTasks.map((task) => (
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
