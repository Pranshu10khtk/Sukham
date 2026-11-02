/**
 * taskHelpers.js
 * Comprehensive utility functions for date calculations, filtering, and sorting
 */

/**
 * Format a date string into human-friendly format (e.g. "Oct 27, 2026")
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Get current date formatted for display (e.g. "Tuesday, October 27, 2026")
 */
export function getCurrentDateFormatted() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Get dynamic greeting based on current local hour
 */
export function getTimeOfDayGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Normalize date to midnight (00:00:00) for local date comparison
 */
function normalizeToLocalDate(date) {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Check if a date string is today
 */
export function isToday(dateString) {
  if (!dateString) return false;
  const target = normalizeToLocalDate(dateString);
  const today = normalizeToLocalDate(new Date());
  return target.getTime() === today.getTime();
}

/**
 * Check if a date string is in the past (overdue)
 */
export function isOverdue(dateString) {
  if (!dateString) return false;
  const target = normalizeToLocalDate(dateString);
  const today = normalizeToLocalDate(new Date());
  return target.getTime() < today.getTime();
}

/**
 * Check if a date string is in the future
 */
export function isUpcoming(dateString) {
  if (!dateString) return false;
  const target = normalizeToLocalDate(dateString);
  const today = normalizeToLocalDate(new Date());
  return target.getTime() > today.getTime();
}

/**
 * Format due date label and status badge type
 */
export function getDueDateStatus(dueDateString, status) {
  if (!dueDateString) return null;
  if (status === 'completed') {
    return {
      label: formatDate(dueDateString),
      type: 'completed',
    };
  }

  if (isOverdue(dueDateString)) {
    return {
      label: `Overdue (${formatDate(dueDateString)})`,
      type: 'overdue',
    };
  }

  if (isToday(dueDateString)) {
    return {
      label: 'Due Today',
      type: 'today',
    };
  }

  return {
    label: formatDate(dueDateString),
    type: 'upcoming',
  };
}

/**
 * Calculate dashboard summary statistics directly from task list
 */
export function calculateTaskStats(tasks = []) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const pending = tasks.filter((t) => t.status !== 'completed').length;
  const highPriority = tasks.filter((t) => t.status !== 'completed' && t.priority === 'high').length;
  const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    pending,
    highPriority,
    completionPercentage,
  };
}

/**
 * Calculate "What's Next" prioritised tasks based on:
 * 1. Overdue, unfinished tasks
 * 2. Tasks due today (unfinished)
 * 3. High-priority unfinished tasks
 * 4. Other upcoming unfinished tasks
 * Max items: limit (default 4)
 */
export function getWhatsNextTasks(tasks = [], limit = 4) {
  const unfinished = tasks.filter((t) => t.status !== 'completed');
  const seenIds = new Set();
  const prioritized = [];

  // Helper to add without duplicates
  const addTasks = (items, urgencyTag) => {
    for (const item of items) {
      if (!seenIds.has(item._id) && prioritized.length < limit) {
        seenIds.add(item._id);
        prioritized.push({ ...item, urgencyTag });
      }
    }
  };

  // 1. Overdue unfinished tasks
  const overdueTasks = unfinished.filter((t) => t.dueDate && isOverdue(t.dueDate));
  // Sort overdue earliest first
  overdueTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  addTasks(overdueTasks, 'Overdue');

  // 2. Tasks due today
  const todayTasks = unfinished.filter((t) => t.dueDate && isToday(t.dueDate));
  addTasks(todayTasks, 'Due Today');

  // 3. High priority unfinished tasks
  const highPriorityTasks = unfinished.filter((t) => t.priority === 'high');
  addTasks(highPriorityTasks, 'High Priority');

  // 4. Other upcoming unfinished tasks
  const remainingUpcoming = unfinished.filter((t) => t.dueDate && isUpcoming(t.dueDate));
  remainingUpcoming.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  addTasks(remainingUpcoming, 'Upcoming');

  // 5. If still not enough, grab other pending tasks
  addTasks(unfinished, 'Next in Queue');

  return prioritized;
}
