import React from 'react';
import { Sparkles, Check, CheckCircle, ArrowRight } from 'lucide-react';
import { getWhatsNextTasks, formatDate } from '../utils/taskHelpers';

export default function WhatsNext({ tasks = [], onCompleteTask, onEditTask }) {
  const nextTasks = getWhatsNextTasks(tasks, 3);

  if (nextTasks.length === 0) {
    return (
      <section className="whats-next-card" aria-label="What's Next suggestions">
        <div className="whats-next-header">
          <div className="whats-next-title-group">
            <Sparkles size={20} color="var(--forest-primary)" />
            <h2 className="whats-next-title">What's Next</h2>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 0' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-sage)', display: 'grid', placeItems: 'center', color: 'var(--forest-primary)' }}>
            <CheckCircle size={22} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '14px' }}>
              All caught up!
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              No urgent or overdue tasks require immediate attention right now. Take a deep breath.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="whats-next-card" aria-label="What's Next suggestions">
      <div className="whats-next-header">
        <div className="whats-next-title-group">
          <Sparkles size={20} color="var(--forest-primary)" />
          <h2 className="whats-next-title">What's Next For You</h2>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
          Prioritized by deadline & urgency
        </span>
      </div>

      <div className="whats-next-grid">
        {nextTasks.map((task) => (
          <div key={task._id} className="whats-next-item">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`urgency-badge ${task.urgencyTag.replace(/\s+/g, '-')}`}>
                {task.urgencyTag}
              </span>
              {task.dueDate && (
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {formatDate(task.dueDate)}
                </span>
              )}
            </div>

            <div
              className="whats-next-item-title"
              title={task.title}
              onClick={() => onEditTask?.(task)}
              style={{ cursor: 'pointer' }}
            >
              {task.title}
            </div>

            {task.description && (
              <p
                style={{
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                {task.description}
              </p>
            )}

            <div style={{ marginTop: 'auto', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-light)', fontWeight: 500 }}>
                {task.category}
              </span>

              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={() => onCompleteTask(task)}
                aria-label={`Mark "${task.title}" as complete`}
              >
                <Check size={13} />
                <span>Done</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
