import React, { useState } from 'react';
import { Check, Edit3, Trash2, Calendar, Tag, AlertCircle } from 'lucide-react';
import { getDueDateStatus } from '../utils/taskHelpers';

export default function TaskItem({
  task,
  onToggleComplete,
  onEdit,
  onDelete,
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isCompleted = task.status === 'completed';
  const dueDateInfo = getDueDateStatus(task.dueDate, task.status);

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      setIsDeleting(true);
      await onDelete(task._id);
    } catch {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <article
      className={`task-card-item ${isCompleted ? 'completed' : ''}`}
      id={`task-item-${task._id}`}
    >
      {/* Complete Checkbox */}
      <button
        type="button"
        className={`task-checkbox-btn ${isCompleted ? 'checked' : ''}`}
        onClick={() => onToggleComplete(task)}
        aria-label={isCompleted ? `Mark "${task.title}" as incomplete` : `Mark "${task.title}" as completed`}
        title={isCompleted ? 'Reopen task' : 'Complete task'}
      >
        <Check size={14} strokeWidth={3} />
      </button>

      {/* Main Task Body */}
      <div className="task-body">
        <h3 className={`task-title-text ${isCompleted ? 'done' : ''}`}>
          {task.title}
        </h3>

        {task.description && (
          <p className="task-desc-text">
            {task.description}
          </p>
        )}

        <div className="task-meta-row">
          {/* Priority Badge */}
          <span className={`badge badge-priority ${task.priority}`}>
            {task.priority.toUpperCase()}
          </span>

          {/* Category Badge */}
          <span className="badge badge-category">
            <Tag size={10} />
            <span>{task.category}</span>
          </span>

          {/* Due Date Badge */}
          {dueDateInfo && (
            <span className={`badge badge-due-date ${dueDateInfo.type}`}>
              <Calendar size={10} />
              <span>{dueDateInfo.label}</span>
            </span>
          )}

          {/* Status Badge */}
          {task.status === 'in-progress' && (
            <span className="badge" style={{ backgroundColor: 'var(--bg-sage-light)', color: 'var(--forest-primary)' }}>
              In Progress
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="task-actions">
        <button
          type="button"
          className="btn-icon"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          title="Edit task"
        >
          <Edit3 size={15} />
        </button>

        {confirmDelete ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              className="btn-primary"
              style={{
                backgroundColor: '#B84737',
                padding: '4px 8px',
                fontSize: '11px',
                borderRadius: '6px',
              }}
              onClick={handleDelete}
              disabled={isDeleting}
              aria-label="Confirm delete task"
            >
              {isDeleting ? '...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '6px' }}
              onClick={() => setConfirmDelete(false)}
              aria-label="Cancel delete task"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-icon danger"
            onClick={handleDelete}
            aria-label={`Delete ${task.title}`}
            title="Delete task"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </article>
  );
}
