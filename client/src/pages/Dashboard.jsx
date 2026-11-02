import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import SummaryCards from '../components/SummaryCards';
import WhatsNext from '../components/WhatsNext';
import TaskForm from '../components/TaskForm';
import TaskFilters from '../components/TaskFilters';
import TaskList from '../components/TaskList';
import TaskEditModal from '../components/TaskEditModal';
import { CheckCircle2, X } from 'lucide-react';
import {
  getTasks,
  createTask,
  updateTask,
  completeTask,
  deleteTask,
} from '../services/taskService';
import { getTimeOfDayGreeting, isToday, isUpcoming } from '../utils/taskHelpers';

export default function Dashboard() {
  // Master state
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  // Navigation & Filtering
  const [activeView, setActiveView] = useState('my-day'); // 'my-day' | 'upcoming' | 'all' | 'completed'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');

  // UI state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Greeting
  const greeting = getTimeOfDayGreeting();

  // Temporary success alert helper
  const showSuccess = useCallback((msg) => {
    setSuccessMessage(msg);
  }, []);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  // Load all tasks from backend
  const loadTasks = useCallback(async (isRetry = false) => {
    try {
      if (isRetry) {
        setIsRetrying(true);
      } else {
        setIsLoading(true);
      }
      setError(null);
      const data = await getTasks();
      setTasks(data);
    } catch (err) {
      setError(err.message || 'Unable to connect to the Sukham backend');
    } finally {
      setIsLoading(false);
      setIsRetrying(false);
    }
  }, []);

  useEffect(() => {
    loadTasks(false);
  }, [loadTasks]);

  const handleRetry = useCallback(() => {
    loadTasks(true);
  }, [loadTasks]);

  // Create Task
  const handleAddTask = async (taskPayload) => {
    setIsSaving(true);
    try {
      const created = await createTask(taskPayload);
      setTasks((prev) => [created, ...prev]);
      showSuccess(`Task "${created.title}" added peacefully.`);
      return created;
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle Complete / Reopen
  const handleToggleComplete = async (task) => {
    const isCurrentlyComplete = task.status === 'completed';
    try {
      const updated = await completeTask(task._id, !isCurrentlyComplete);
      setTasks((prev) =>
        prev.map((t) => (t._id === updated._id ? updated : t))
      );
      showSuccess(
        !isCurrentlyComplete
          ? 'Task completed! Wonderful focus.'
          : 'Task reopened as pending.'
      );
    } catch (err) {
      setError(`Failed to update status: ${err.message}`);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setIsEditModalOpen(true);
  };

  // Save Task Edits
  const handleSaveEdit = async (id, updates) => {
    const updated = await updateTask(id, updates);
    setTasks((prev) =>
      prev.map((t) => (t._id === updated._id ? updated : t))
    );
    showSuccess('Task updated successfully.');
  };

  // Delete Task
  const handleDeleteTask = async (id) => {
    await deleteTask(id);
    setTasks((prev) => prev.filter((t) => t._id !== id));
    showSuccess('Task removed peacefully.');
  };

  // Reset Filters
  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setSelectedCategory('all');
    setSortBy('createdAt');
  };

  // View-based filtering & custom filtering logic
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        // 1. Sidebar primary view filter
        if (activeView === 'my-day') {
          // My Day shows uncompleted tasks: created today or due today or not due
          const notDone = task.status !== 'completed';
          if (!notDone) return false;
          if (!task.dueDate) return true;
          return isToday(task.dueDate) || isToday(task.createdAt);
        }

        if (activeView === 'upcoming') {
          return task.status !== 'completed' && task.dueDate && isUpcoming(task.dueDate);
        }

        if (activeView === 'completed') {
          return task.status === 'completed';
        }

        // 'all' view shows everything
        return true;
      })
      .filter((task) => {
        // 2. Category filter (from sidebar or dropdown)
        if (selectedCategory !== 'all' && task.category !== selectedCategory) {
          return false;
        }

        // 3. Status filter
        if (statusFilter !== 'all' && task.status !== statusFilter) {
          return false;
        }

        // 4. Priority filter
        if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
          return false;
        }

        // 5. Search query matching title or description
        if (searchQuery.trim() !== '') {
          const q = searchQuery.toLowerCase();
          const matchTitle = task.title?.toLowerCase().includes(q);
          const matchDesc = task.description?.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }

        return true;
      })
      .sort((a, b) => {
        // Sorting logic
        if (sortBy === 'dueDate') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        }

        if (sortBy === 'priority') {
          const weights = { high: 3, medium: 2, low: 1 };
          return (weights[b.priority] || 0) - (weights[a.priority] || 0);
        }

        if (sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '');
        }

        // Default: createdAt descending
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [tasks, activeView, selectedCategory, statusFilter, priorityFilter, searchQuery, sortBy]);

  // Determine view title
  const viewTitle = useMemo(() => {
    const titles = {
      'my-day': 'My Day Focus',
      'upcoming': 'Upcoming Tasks',
      'all': 'All Mindful Actions',
      'completed': 'Completed Milestones',
    };
    const base = titles[activeView] || 'Tasks';
    return selectedCategory !== 'all' ? `${base} • ${selectedCategory}` : base;
  }, [activeView, selectedCategory]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    selectedCategory !== 'all' ||
    sortBy !== 'createdAt';

  return (
    <div className="sukham-app-layout">
      {/* Sidebar Navigation */}
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        tasks={tasks}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="sukham-main-area">
        {/* Top Header */}
        <Header
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          serverStatus={error ? 'error' : isLoading ? 'connecting' : 'connected'}
        />

        {/* Dashboard Main Container */}
        <main className="dashboard-container">
          {/* Success Banner Notification */}
          {successMessage && (
            <div className="success-banner" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>{successMessage}</span>
              </div>
              <button
                type="button"
                className="close-banner-btn"
                onClick={() => setSuccessMessage(null)}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Welcome Greeting */}
          <section className="welcome-section">
            <span className="welcome-eyebrow">Your Mindful Workspace</span>
            <h1 className="welcome-title">{greeting}. Welcome to your calm space.</h1>
            <p className="welcome-subtitle">
              Progress, not perfection. Focus on one intentional task at a time.
            </p>
          </section>

          {/* Live Summary Statistics */}
          <SummaryCards tasks={tasks} />

          {/* What's Next Prioritization */}
          <WhatsNext
            tasks={tasks}
            onCompleteTask={handleToggleComplete}
            onEditTask={handleOpenEdit}
          />

          {/* Task Creation Form */}
          <TaskForm onAddTask={handleAddTask} isSaving={isSaving} />

          {/* Search, Filter & Sort Controls */}
          <TaskFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            priorityFilter={priorityFilter}
            onPriorityChange={setPriorityFilter}
            categoryFilter={selectedCategory}
            onCategoryChange={setSelectedCategory}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onClearFilters={handleClearFilters}
          />

          {/* Filtered Task List */}
          <TaskList
            tasks={filteredTasks}
            isLoading={isLoading}
            isRetrying={isRetrying}
            error={error}
            onRetry={handleRetry}
            onToggleComplete={handleToggleComplete}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteTask}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            viewTitle={viewTitle}
          />
        </main>

        {/* Calm Footer */}
        <footer className="sukham-footer">
          <p>Sukham — A mindful task manager. Take a breath. You are doing well. ♡</p>
        </footer>
      </div>

      {/* Task Edit Modal */}
      <TaskEditModal
        task={editingTask}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
