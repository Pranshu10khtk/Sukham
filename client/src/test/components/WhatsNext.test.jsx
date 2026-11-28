import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import WhatsNext from '../../components/WhatsNext';

describe('Component Test: WhatsNext', () => {
  it('renders "All caught up!" when no pending tasks exist', () => {
    render(<WhatsNext tasks={[]} />);
    expect(screen.getByText(/All caught up!/i)).toBeInTheDocument();
  });

  it('renders prioritized tasks when pending tasks exist', () => {
    const mockTasks = [
      {
        _id: 'task-1',
        title: 'Deep Meditation Session',
        status: 'pending',
        priority: 'high',
        category: 'Health',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
      },
    ];

    const onComplete = vi.fn();
    const onEdit = vi.fn();

    render(<WhatsNext tasks={mockTasks} onCompleteTask={onComplete} onEditTask={onEdit} />);

    expect(screen.getByText("What's Next For You")).toBeInTheDocument();
    expect(screen.getByText('Deep Meditation Session')).toBeInTheDocument();
  });

  it('triggers onCompleteTask callback when check button is clicked', () => {
    const mockTasks = [
      {
        _id: 'task-1',
        title: 'Mindful Reading',
        status: 'pending',
        priority: 'medium',
        category: 'Study',
      },
    ];

    const onComplete = vi.fn();
    render(<WhatsNext tasks={mockTasks} onCompleteTask={onComplete} />);

    const completeBtn = screen.getByRole('button', { name: /complete/i });
    fireEvent.click(completeBtn);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ _id: 'task-1' }));
  });
});
