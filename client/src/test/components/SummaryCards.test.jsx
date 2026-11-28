import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SummaryCards from '../../components/SummaryCards';

describe('Component Test: SummaryCards', () => {
  it('renders zero metrics when no tasks are passed', () => {
    render(<SummaryCards tasks={[]} />);
    expect(screen.getByText('Total Tasks')).toBeInTheDocument();
    expect(screen.getByText('0% overall completion')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('High Priority')).toBeInTheDocument();
  });

  it('renders correct task metrics and completion percentage', () => {
    const mockTasks = [
      { _id: '1', title: 'Task 1', status: 'completed', priority: 'medium' },
      { _id: '2', title: 'Task 2', status: 'completed', priority: 'low' },
      { _id: '3', title: 'Task 3', status: 'pending', priority: 'high' },
      { _id: '4', title: 'Task 4', status: 'pending', priority: 'low' },
    ];

    render(<SummaryCards tasks={mockTasks} />);
    // Total should be 4
    expect(screen.getByText('4')).toBeInTheDocument();
    // 2 completed / 4 total = 50%
    expect(screen.getByText('50% overall completion')).toBeInTheDocument();
    // 2 pending & 2 completed both show 2
    expect(screen.getAllByText('2')).toHaveLength(2);
    // 1 high priority
    expect(screen.getByText('1')).toBeInTheDocument();
  });
});
