import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';

const CATEGORIES = ['Personal', 'Study', 'Work', 'Health', 'Other'];
const PRIORITIES = [
  { value: 'low', label: 'Low Priority' },
  { value: 'medium', label: 'Medium Priority' },
  { value: 'high', label: 'High Priority' },
];
const STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export default function TaskEditModal({ task, isOpen, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [reminderAt, setReminderAt] = useState('');
  const [priority, setPriority] = useState('medium');
  const [category, setCategory] = useState('Personal');
  const [status, setStatus] = useState('pending');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
      if (task.reminderAt) {
        const d = new Date(task.reminderAt);
        const pad = (n) => String(n).padStart(2, '0');
        const formatted = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        setReminderAt(formatted);
      } else {
        setReminderAt('');
      }
      setPriority(task.priority || 'medium');
      setCategory(task.category || 'Personal');
      setStatus(task.status || 'pending');
      setError('');
    }
  }, [task]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Title cannot be empty.');
      return;
    }

    if (trimmedTitle.length > 120) {
      setError('Title cannot exceed 120 characters.');
      return;
    }

    try {
      setIsSaving(true);
      await onSave(task._id, {
        title: trimmedTitle,
        description: description.trim(),
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        reminderAt: reminderAt ? new Date(reminderAt).toISOString() : null,
        priority,
        category,
        status,
      });
      setIsSaving(false);
      onClose();
    } catch (err) {
      setIsSaving(false);
      setError(err.message || 'Failed to update task');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-task-modal-title"
    >
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="edit-task-modal-title" className="modal-title">
            Edit Task Details
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close edit dialog"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="error-alert" style={{ padding: '10px 14px', fontSize: '13px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {/* Title */}
            <div className="form-group">
              <label htmlFor="edit-task-title" className="form-label">
                Title *
              </label>
              <input
                id="edit-task-title"
                type="text"
                className="task-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
                disabled={isSaving}
              />
            </div>

            {/* Description */}
            <div className="form-group">
              <label htmlFor="edit-task-desc" className="form-label">
                Description (Optional)
              </label>
              <textarea
                id="edit-task-desc"
                className="form-control-input"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                placeholder="Add more context or breakdown steps..."
                disabled={isSaving}
                style={{ resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {/* Due Date */}
              <div className="form-group">
                <label htmlFor="edit-task-due" className="form-label">
                  Due Date
                </label>
                <input
                  id="edit-task-due"
                  type="date"
                  className="form-control-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  disabled={isSaving}
                />
              </div>

              {/* Priority */}
              <div className="form-group">
                <label htmlFor="edit-task-priority" className="form-label">
                  Priority
                </label>
                <select
                  id="edit-task-priority"
                  className="form-control-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  disabled={isSaving}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Push Notification Reminder */}
            <div className="form-group">
              <label htmlFor="edit-task-reminder" className="form-label">
                Reminder (Push Notification)
              </label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  id="edit-task-reminder"
                  type="datetime-local"
                  className="form-control-input"
                  value={reminderAt}
                  onChange={(e) => setReminderAt(e.target.value)}
                  disabled={isSaving}
                />
                {reminderAt && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setReminderAt('')}
                    title="Clear reminder"
                    style={{ padding: '6px 12px', fontSize: '12px', whiteSpace: 'nowrap' }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {/* Category */}
              <div className="form-group">
                <label htmlFor="edit-task-cat" className="form-label">
                  Category
                </label>
                <select
                  id="edit-task-cat"
                  className="form-control-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={isSaving}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div className="form-group">
                <label htmlFor="edit-task-status" className="form-label">
                  Status
                </label>
                <select
                  id="edit-task-status"
                  className="form-control-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={isSaving}
                >
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSaving || !title.trim()}
              id="save-edited-task-btn"
            >
              <Save size={15} />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
