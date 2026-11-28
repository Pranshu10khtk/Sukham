import React from 'react';
import { Link } from 'react-router-dom';
import { Tag, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { useTasks } from '../context/taskContext';

const CATEGORIES_METADATA = [
  {
    name: 'Personal',
    slug: 'personal',
    color: 'var(--cat-personal)',
    description: 'Routines, mindful habits, self-care, and personal errands.',
    bg: '#EAF0F6',
  },
  {
    name: 'Study',
    slug: 'study',
    color: 'var(--cat-study)',
    description: 'Learning, reading, courses, and skill development.',
    bg: '#F5EFF9',
  },
  {
    name: 'Work',
    slug: 'work',
    color: 'var(--cat-work)',
    description: 'Projects, deliverables, collaborations, and career focus.',
    bg: '#F8F1EB',
  },
  {
    name: 'Health',
    slug: 'health',
    color: 'var(--cat-health)',
    description: 'Exercise, nutrition, hydration, meditation, and rest.',
    bg: '#EBF5F0',
  },
  {
    name: 'Other',
    slug: 'other',
    color: 'var(--cat-other)',
    description: 'Miscellaneous intentional tasks and general items.',
    bg: '#F4F4EE',
  },
];

export default function Categories() {
  const { tasks } = useTasks();

  return (
    <div className="view-page categories-overview-view">
      {/* Header */}
      <section className="view-header">
        <div className="view-title-group">
          <div
            className="view-icon-badge"
            style={{ backgroundColor: 'var(--bg-sage)', color: 'var(--forest-primary)' }}
          >
            <Tag size={22} />
          </div>
          <div>
            <h1 className="view-title">Task Categories</h1>
            <p className="view-subtitle">

            </p>
          </div>
        </div>
      </section>

      {/* Category Cards Grid */}
      <div className="categories-grid">
        {CATEGORIES_METADATA.map((cat) => {
          const categoryTasks = tasks.filter((t) => t.category === cat.name);
          const activeTasks = categoryTasks.filter((t) => t.status !== 'completed');
          const activeCount = activeTasks.length;
          const completedCount = categoryTasks.filter((t) => t.status === 'completed').length;
          const total = categoryTasks.length;
          const completionPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

          // Priority breakdown for active tasks in this category
          const highCount = activeTasks.filter((t) => (t.priority || 'medium').toLowerCase() === 'high').length;
          const medCount = activeTasks.filter((t) => (t.priority || 'medium').toLowerCase() === 'medium').length;
          const lowCount = activeTasks.filter((t) => (t.priority || 'medium').toLowerCase() === 'low').length;

          return (
            <div key={cat.name} className="category-card-item">
              <div className="category-card-top">
                <div
                  className="category-pill-indicator"
                  style={{ backgroundColor: cat.bg, color: cat.color }}
                >
                  <span
                    className="cat-dot-large"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span>{cat.name}</span>
                </div>
                <span className="cat-total-count">{total} total</span>
              </div>

              <p className="category-card-desc">{cat.description}</p>

              <div className="category-card-stats">
                <div className="cat-stat">
                  <Clock size={14} className="stat-icon" />
                  <span>{activeCount} pending</span>
                </div>
                <div className="cat-stat">
                  <CheckCircle2 size={14} className="stat-icon" color="var(--forest-primary)" />
                  <span>{completedCount} done ({completionPct}%)</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="cat-progress-track">
                <div
                  className="cat-progress-bar"
                  style={{
                    width: `${completionPct}%`,
                    backgroundColor: cat.color,
                  }}
                />
              </div>

              {/* Priority Section */}
              <div className="cat-card-priority-row" aria-label={`Priority breakdown for ${cat.name}`}>
                <span className="cat-card-priority-title">Priority</span>
                <div className="cat-card-priority-badges">
                  <span className="cat-priority-badge high" title={`${highCount} high priority tasks`}>
                    High {highCount}
                  </span>
                  <span className="cat-priority-badge medium" title={`${medCount} medium priority tasks`}>
                    Med {medCount}
                  </span>
                  <span className="cat-priority-badge low" title={`${lowCount} low priority tasks`}>
                    Low {lowCount}
                  </span>
                </div>
              </div>

              <Link
                to={`/dashboard/categories/${cat.slug}`}
                className="category-view-link"
              >
                <span>View {cat.name} Tasks</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

