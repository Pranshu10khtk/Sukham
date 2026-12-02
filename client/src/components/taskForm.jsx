import React, { useState, useEffect } from 'react';
import { Plus, AlertCircle } from 'lucide-react';
import { useTasks } from '../context/taskContext';

const CATEGORIES = ['Personal', 'Study', 'Work', 'Health', 'Other'];

export default function TaskForm({ defaultCategory = 'Personal', inputRef }) {
  const { createTask } = useTasks();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [priority, setPriority] = useState('medium');
  const [reminderAt, setReminderAt] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // Keep category in sync with page context (e.g. browsing /categories/study)
  useEffect(() => {
    if (defaultCategory) {
      setCategory(defaultCategory);
    }
  }, [defaultCategory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a task name.');
      return;
    }

    if (trimmedTitle.length > 120) {
      setError('Task name cannot exceed 120 characters.');
      return;
    }

    try {
      setIsSaving(true);
      await createTask({
        title: trimmedTitle,
        category,
        priority,
        dueDate: reminderAt ? new Date(reminderAt).toISOString() : null,
        reminderAt: reminderAt ? new Date(reminderAt).toISOString() : null,
      });

      // Reset form fields
      setTitle('');
      setReminderAt('');
      setCategory(defaultCategory || 'Personal');
      setPriority('medium');
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to create task');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="task-form-panel" aria-label="Simple task creation form">
      <form onSubmit={handleSubmit} className="task-form-simple">
        <div className="task-form-row">
          {/* Task Name Input */}
          <input
            ref={inputRef}
            id="task-title-input"
            type="text"
            className="task-title-input"
            placeholder="Add a task... (e.g. Revise DBMS notes)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            aria-label="Task name"
            required
            disabled={isSaving}
          />

          {/* Category Dropdown */}
          <select
            className="task-select-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Select category"
            disabled={isSaving}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Priority Dropdown */}
          <select
            className="task-select-input task-priority-select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            aria-label="Select priority"
            disabled={isSaving}
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          {/* Due Date and Time (Optional) */}
          <div className="task-date-wrapper" title="Due date and time (optional)">
            <label htmlFor="task-reminder-input" className="task-date-mobile-label">
              Due date &amp; time (optional)
            </label>
            <input
              id="task-reminder-input"
              type="datetime-local"
              className="task-date-input task-reminder-input"
              value={reminderAt}
              onChange={(e) => setReminderAt(e.target.value)}
              aria-label="Due date and time (optional)"
              title="Due date and time (optional)"
              disabled={isSaving}
            />
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            className="btn-primary"
            disabled={isSaving || !title.trim()}
            id="add-task-submit-btn"
            aria-label="Add Task"
          >
            <Plus size={16} />
            <span>{isSaving ? 'Adding...' : 'Add Task'}</span>
          </button>
        </div>

        {error && (
          <div className="task-form-error" role="alert">
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}
      </form>
    </section>
  );
}
