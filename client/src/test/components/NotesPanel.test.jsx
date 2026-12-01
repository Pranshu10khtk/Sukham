import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import NotesPanel from '../../components/NotesPanel';

const { createNote, deleteNote, getNotes, setNotePinned, updateNote } = vi.hoisted(() => ({
  createNote: vi.fn(),
  deleteNote: vi.fn(),
  getNotes: vi.fn(),
  setNotePinned: vi.fn(),
  updateNote: vi.fn(),
}));

vi.mock('../../services/noteService', () => ({
  createNote,
  deleteNote,
  getNotes,
  setNotePinned,
  updateNote,
}));

describe('NotesPanel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    getNotes.mockResolvedValue([]);
  });

  it('saves and displays a new note', async () => {
    const note = {
      _id: 'note-1',
      content: 'Remember to take a break',
      pinned: false,
      createdAt: new Date().toISOString(),
    };
    createNote.mockResolvedValue(note);

    render(<NotesPanel />);
    fireEvent.change(await screen.findByLabelText('Write a note'), {
      target: { value: 'Remember to take a break' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Note' }));

    expect(await screen.findByText('Remember to take a break')).toBeInTheDocument();
    expect(createNote).toHaveBeenCalledWith('Remember to take a break', { keepalive: false });
  });

  it('automatically saves new note text after the debounce delay', async () => {
    const note = {
      _id: 'note-auto-1',
      content: 'A note saved while typing',
      pinned: false,
      createdAt: new Date().toISOString(),
    };
    createNote.mockResolvedValue(note);

    render(<NotesPanel />);
    const input = screen.getByLabelText('Write a note');
    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: note.content } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });

    expect(createNote).toHaveBeenCalledWith(note.content, { keepalive: false });
    expect(screen.getAllByText(note.content).length).toBeGreaterThan(0);
  });

  it('flushes a pending autosave when leaving the Notes page', async () => {
    const note = {
      _id: 'note-flush-1',
      content: 'Save this before leaving',
      pinned: false,
      createdAt: new Date().toISOString(),
    };
    createNote.mockResolvedValue(note);

    const { unmount } = render(<NotesPanel />);
    fireEvent.change(screen.getByLabelText('Write a note'), {
      target: { value: note.content },
    });
    unmount();

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(createNote).toHaveBeenCalledWith(note.content, { keepalive: true });
  });

  it('automatically saves edits to existing notes', async () => {
    const note = {
      _id: 'note-auto-edit',
      content: 'Original note',
      pinned: false,
      createdAt: new Date().toISOString(),
    };
    getNotes.mockResolvedValue([note]);
    updateNote.mockImplementation(async (_id, content) => ({ ...note, content }));

    render(<NotesPanel />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit note' }));
    const input = screen.getByRole('textbox', { name: 'Edit note' });
    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: 'Edited automatically' } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });

    expect(updateNote).toHaveBeenCalledWith(note._id, 'Edited automatically', { keepalive: false });
    expect(screen.getByRole('textbox', { name: 'Edit note' })).toHaveValue('Edited automatically');
  });

  it('shows a loading error and allows retrying', async () => {
    getNotes.mockRejectedValueOnce(new Error('Notes service unavailable'));

    render(<NotesPanel />);
    expect(await screen.findByText('Notes service unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(getNotes).toHaveBeenCalledTimes(2));
  });
});
