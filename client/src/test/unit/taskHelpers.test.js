import { describe, it, expect } from 'vitest';
import {
  formatDate,
  getCurrentDateFormatted,
  getGreeting,
  getGreetingDisplayName,
  getMsUntilNextGreeting,
  isToday,
  isOverdue,
  isUpcoming,
  getDueDateStatus,
  calculateTaskStats,
  getWhatsNextTasks,
} from '../../utils/taskHelpers';

describe('Frontend Unit Tests: taskHelpers', () => {
  describe('formatDate', () => {
    it('formats ISO date strings to human readable format', () => {
      const formatted = formatDate('2026-10-27T10:00:00.000Z');
      expect(formatted).toMatch(/Oct 27, 2026/);
    });

    it('returns empty string for null or invalid dates', () => {
      expect(formatDate(null)).toBe('');
      expect(formatDate('invalid-date-xyz')).toBe('');
    });
  });

  describe('getGreeting & getGreetingDisplayName', () => {
    it('returns Good morning between 5:00 and 11:59', () => {
      const morning = new Date(2026, 9, 27, 8, 30);
      expect(getGreeting(morning)).toBe('Good morning');
    });

    it('returns Good afternoon between 12:00 and 16:59', () => {
      const afternoon = new Date(2026, 9, 27, 13, 0);
      expect(getGreeting(afternoon)).toBe('Good afternoon');
    });

    it('returns Good evening between 17:00 and 20:59', () => {
      const evening = new Date(2026, 9, 27, 18, 15);
      expect(getGreeting(evening)).toBe('Good evening');
    });

    it('returns Good night between 21:00 and 4:59', () => {
      const night = new Date(2026, 9, 27, 22, 0);
      expect(getGreeting(night)).toBe('Good night');
    });

    it('extracts first name correctly or falls back to "there"', () => {
      expect(getGreetingDisplayName('Pranshu Agrawal')).toBe('Pranshu');
      expect(getGreetingDisplayName('  Sukham User  ')).toBe('Sukham');
      expect(getGreetingDisplayName('')).toBe('there');
      expect(getGreetingDisplayName(null)).toBe('there');
    });

    it('computes positive ms until next greeting transition', () => {
      const morning = new Date(2026, 9, 27, 8, 0, 0);
      const ms = getMsUntilNextGreeting(morning);
      expect(ms).toBeGreaterThan(0);
      expect(ms).toBe(4 * 60 * 60 * 1000); // 8:00 AM -> 12:00 PM = 4 hours
    });
  });

  describe('Date comparisons: isToday, isOverdue, isUpcoming', () => {
    it('accurately identifies today vs past vs future', () => {
      const today = new Date().toISOString();
      const past = new Date(Date.now() - 3 * 86400000).toISOString();
      const future = new Date(Date.now() + 3 * 86400000).toISOString();

      expect(isToday(today)).toBe(true);
      expect(isOverdue(past)).toBe(true);
      expect(isUpcoming(future)).toBe(true);
      expect(isOverdue(today)).toBe(false);
    });
  });

  describe('calculateTaskStats', () => {
    it('accurately calculates stats and percentage', () => {
      const mockTasks = [
        { _id: '1', title: 'Task 1', status: 'completed', priority: 'low' },
        { _id: '2', title: 'Task 2', status: 'pending', priority: 'high' },
        { _id: '3', title: 'Task 3', status: 'pending', priority: 'medium' },
        { _id: '4', title: 'Task 4', status: 'completed', priority: 'high' },
      ];

      const stats = calculateTaskStats(mockTasks);
      expect(stats.total).toBe(4);
      expect(stats.completed).toBe(2);
      expect(stats.pending).toBe(2);
      expect(stats.highPriority).toBe(1); // Only unfinished high priority
      expect(stats.completionPercentage).toBe(50);
    });

    it('handles empty task list gracefully', () => {
      const stats = calculateTaskStats([]);
      expect(stats.total).toBe(0);
      expect(stats.completed).toBe(0);
      expect(stats.pending).toBe(0);
      expect(stats.highPriority).toBe(0);
      expect(stats.completionPercentage).toBe(0);
    });
  });

  describe('getWhatsNextTasks', () => {
    it('prioritizes overdue and high priority tasks over low priority future tasks', () => {
      const overdueTask = {
        _id: '1',
        title: 'Overdue Task',
        status: 'pending',
        priority: 'low',
        dueDate: new Date(Date.now() - 86400000).toISOString(),
      };
      const highPriorityTask = {
        _id: '2',
        title: 'Urgent Task',
        status: 'pending',
        priority: 'high',
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
      };
      const lowPriorityFutureTask = {
        _id: '3',
        title: 'Later Task',
        status: 'pending',
        priority: 'low',
        dueDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      };

      const prioritized = getWhatsNextTasks([lowPriorityFutureTask, highPriorityTask, overdueTask]);
      expect(prioritized[0]._id).toBe(overdueTask._id);
      expect(prioritized[1]._id).toBe(highPriorityTask._id);
    });
  });
});
