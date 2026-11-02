import React from 'react';
import { Sun, Sparkles, FilterX } from 'lucide-react';

export default function EmptyState({
  type = 'empty',
  title = 'A Fresh Canvas',
  description = 'Your task list is clear and peaceful. Add a small step above to begin your day.',
  onAction,
  actionLabel,
}) {
  return (
    <div className="empty-state-card" role="status">
      <div className="empty-state-icon">
        {type === 'filtered' ? <FilterX size={26} /> : <Sun size={26} />}
      </div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-desc">{description}</p>
      {onAction && actionLabel && (
        <button
          type="button"
          className="btn-secondary"
          onClick={onAction}
          style={{ marginTop: '8px' }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
