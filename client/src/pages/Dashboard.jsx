import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Pin } from 'lucide-react';
import SummaryCards from '../components/SummaryCards';
import WhatsNext from '../components/WhatsNext';
import TaskForm from '../components/taskForm';
import TaskFilters from '../components/taskFilters';
import TaskList from '../components/TaskList';
import { useTasks } from '../context/taskContext';
import { useAuth } from '../context/AuthContext';
import {
  getGreeting,
  getGreetingDisplayName,
  getMsUntilNextGreeting,
  isToday,
  isUpcoming,
} from '../utils/taskHelpers';

export default function Dashboard() {
  const {
    tasks,
    isLoading,
    isRetrying,
    error,
    loadTasks,
    createTask,
    toggleComplete,
    deleteTask,
    openEditModal,
  } = useTasks();

  const { user } = useAuth();

  // Navigation & Filtering
  const [activeView, setActiveView] = useState('all'); // 'my-day' | 'upcoming' | 'all' | 'completed'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');

  // Dynamic local-time greeting (updates automatically at period boundaries and on focus/visibility)
  const [greeting, setGreeting] = useState(() => getGreeting());
  const displayName = getGreetingDisplayName(user?.name);

  useEffect(() => {
    let isActive = true;
    let timeoutId;

    const scheduleNextUpdate = () => {
      clearTimeout(timeoutId);
      const delay = getMsUntilNextGreeting() + 50;
      timeoutId = setTimeout(() => {
        if (!isActive) return;
        setGreeting(getGreeting());
        scheduleNextUpdate();
      }, delay);
    };

    const syncGreeting = () => {
      if (!isActive) return;
      setGreeting(getGreeting());
      scheduleNextUpdate();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncGreeting();
      }
    };

    scheduleNextUpdate();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', syncGreeting);

    return () => {
      isActive = false;
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', syncGreeting);
    };
  }, []);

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
        // 1. View filter
        if (activeView === 'my-day') {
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

        return true;
      })
      .filter((task) => {
        // 2. Category filter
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

        // 5. Search query
        if (searchQuery.trim() !== '') {
          const q = searchQuery.toLowerCase();
          const matchTitle = task.title?.toLowerCase().includes(q);
          const matchDesc = task.description?.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }

        return true;
      })
      .sort((a, b) => {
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
    <div className="view-page dashboard-overview-view">
      {/* Welcome Greeting */}
      <section className="welcome-section">
        <div className="welcome-copy">
          <span className="welcome-eyebrow">Your Mindful Workspace</span>
          <h1 className="welcome-title">
            {greeting}, {displayName}.
          </h1>
          <p className="welcome-subtitle"></p>
        </div>
        <Link
          to="/dashboard/notes"
          className="btn-secondary dashboard-notes-button"
          aria-label="Open Notes"
        >
          <Pin size={15} />
          <span>Notes</span>
        </Link>
      </section>

      {/* Live Summary Statistics */}
      <SummaryCards tasks={tasks} />

      {/* What's Next Prioritization */}
      <WhatsNext
        tasks={tasks}
        onCompleteTask={toggleComplete}
        onEditTask={openEditModal}
      />

      {/* Task Creation Form */}
      <TaskForm onAddTask={createTask} />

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
        onRetry={() => loadTasks(true)}
        onToggleComplete={toggleComplete}
        onEdit={openEditModal}
        onDelete={deleteTask}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
        viewTitle={viewTitle}
      />
    </div>
  );
}
