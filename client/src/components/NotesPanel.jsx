import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Lightbulb, LoaderCircle, Pencil, Pin, PinOff, Save, Trash2, X } from 'lucide-react';
import {
  createNote,
  deleteNote,
  getNotes,
  setNotePinned,
  updateNote,
} from '../services/noteService';

const MAX_NOTE_LENGTH = 2000;

function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });
}

export default function NotesPanel() {
  const [notes, setNotes] = useState([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [workingNoteId, setWorkingNoteId] = useState(null);
  const [error, setError] = useState('');
  const [canRetryLoad, setCanRetryLoad] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [draftStatus, setDraftStatus] = useState('idle');
  const [editingStatus, setEditingStatus] = useState('saved');
  const draftRef = useRef('');
  const draftNoteIdRef = useRef(null);
  const savedDraftContentRef = useRef('');
  const draftSaveChainRef = useRef(Promise.resolve());
  const draftSaveTimerRef = useRef(null);
  const editingIdRef = useRef(null);
  const editingContentRef = useRef('');
  const originalEditingContentRef = useRef('');
  const savedEditingContentRef = useRef('');
  const editSaveChainRef = useRef(Promise.resolve());
  const editSaveTimerRef = useRef(null);
  const mountedRef = useRef(false);
  const draftSaveRef = useRef(null);
  const editSaveRef = useRef(null);
  const flushSavesRef = useRef(() => {});

  const retryLoadNotes = () => {
    setIsLoading(true);
    setError('');
    setCanRetryLoad(false);
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    let isActive = true;
    getNotes()
      .then((loadedNotes) => {
        if (!isActive) return;
        setNotes(loadedNotes);
        setError('');
        setCanRetryLoad(false);
      })
      .catch((loadError) => {
        if (!isActive) return;
        setError(loadError.message || 'Unable to load your notes.');
        setCanRetryLoad(true);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [reloadKey]);

  const saveDraft = useCallback((value, { keepalive = false } = {}) => {
    const content = value.trim();
    if (!content) return Promise.resolve(null);

    const operation = draftSaveChainRef.current.catch(() => {}).then(async () => {
      if (content === savedDraftContentRef.current) {
        if (mountedRef.current && draftRef.current.trim() === content) setDraftStatus('saved');
        return null;
      }
      if (mountedRef.current) setDraftStatus('saving');

      const note = draftNoteIdRef.current
        ? await updateNote(draftNoteIdRef.current, content, { keepalive })
        : await createNote(content, { keepalive });

      draftNoteIdRef.current = note._id;
      savedDraftContentRef.current = note.content;
      if (mountedRef.current) {
        setNotes((current) => sortNotes([note, ...current.filter((item) => item._id !== note._id)]));
        if (draftRef.current.trim() === content) setDraftStatus('saved');
      }
      return note;
    });

    const handledOperation = operation.catch((saveError) => {
      if (mountedRef.current) {
        setError(saveError.message || 'Unable to save this note.');
        if (draftRef.current.trim() === content) setDraftStatus('error');
      }
      throw saveError;
    });
    draftSaveChainRef.current = handledOperation;
    return handledOperation;
  }, []);

  const saveEditedNote = useCallback((noteId, value, { keepalive = false } = {}) => {
    const content = value.trim();
    if (!content) return Promise.resolve(null);

    const operation = editSaveChainRef.current.catch(() => {}).then(async () => {
      if (content === savedEditingContentRef.current) {
        if (mountedRef.current && editingIdRef.current === noteId) setEditingStatus('saved');
        return null;
      }
      if (mountedRef.current) {
        setWorkingNoteId(noteId);
        if (editingIdRef.current === noteId) setEditingStatus('saving');
      }

      const updatedNote = await updateNote(noteId, content, { keepalive });
      savedEditingContentRef.current = updatedNote.content;
      if (mountedRef.current) {
        setNotes((current) => sortNotes(
          current.map((note) => note._id === noteId ? updatedNote : note)
        ));
        if (editingIdRef.current === noteId && editingContentRef.current.trim() === content) {
          setEditingStatus('saved');
        }
      }
      return updatedNote;
    });

    const handledOperation = operation.catch((saveError) => {
      if (mountedRef.current) {
        setError(saveError.message || 'Unable to update this note.');
        if (editingIdRef.current === noteId) setEditingStatus('error');
      }
      throw saveError;
    }).finally(() => {
      if (mountedRef.current) setWorkingNoteId(null);
    });
    editSaveChainRef.current = handledOperation;
    return handledOperation;
  }, []);

  useEffect(() => {
    draftSaveRef.current = saveDraft;
    editSaveRef.current = saveEditedNote;
    flushSavesRef.current = () => {
      if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
      if (editSaveTimerRef.current) clearTimeout(editSaveTimerRef.current);

      const draftContent = draftRef.current.trim();
      if (draftContent && draftContent !== savedDraftContentRef.current) {
        draftSaveRef.current(draftRef.current, { keepalive: true }).catch(() => {});
      }

      const noteId = editingIdRef.current;
      const editingContent = editingContentRef.current.trim();
      if (noteId && editingContent && editingContent !== savedEditingContentRef.current) {
        editSaveRef.current(noteId, editingContent, { keepalive: true }).catch(() => {});
      }
    };

    mountedRef.current = true;
    const handlePageHide = () => flushSavesRef.current();
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      mountedRef.current = false;
      flushSavesRef.current();
    };
  }, [saveDraft, saveEditedNote]);

  const handleDraftChange = (event) => {
    const value = event.target.value;
    setDraft(value);
    draftRef.current = value;
    setDraftStatus(value.trim() ? 'pending' : 'idle');
    setError('');

    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    if (value.trim()) {
      draftSaveTimerRef.current = setTimeout(() => {
        draftSaveRef.current(value).catch(() => {});
      }, 600);
    }
  };

  const flushDraft = () => {
    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    draftSaveRef.current(draftRef.current).catch(() => {});
  };

  const handleEditingChange = (noteId, event) => {
    const value = event.target.value;
    setEditingContent(value);
    editingContentRef.current = value;
    setEditingStatus(value.trim() ? 'pending' : 'saved');
    setError('');
    setCanRetryLoad(false);

    if (editSaveTimerRef.current) clearTimeout(editSaveTimerRef.current);
    if (value.trim()) {
      editSaveTimerRef.current = setTimeout(() => {
        editSaveRef.current(noteId, value).catch(() => {});
      }, 600);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || isSaving) return;

    setIsSaving(true);
    setError('');
    setCanRetryLoad(false);
    try {
      await saveDraft(content);
      if (draftRef.current.trim() !== content) return;
      if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
      draftNoteIdRef.current = null;
      savedDraftContentRef.current = '';
      draftRef.current = '';
      setDraft('');
      setDraftStatus('idle');
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this note.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = async (event, noteId) => {
    event.preventDefault();
    if (!editingContentRef.current.trim() || workingNoteId) return;

    try {
      if (editSaveTimerRef.current) clearTimeout(editSaveTimerRef.current);
      await saveEditedNote(noteId, editingContentRef.current);
      editingIdRef.current = null;
      editingContentRef.current = '';
      setEditingId(null);
      setEditingContent('');
      setCanRetryLoad(false);
    } catch (saveError) {
      setError(saveError.message || 'Unable to update this note.');
    }
  };

  const handleStartEditing = (note) => {
    editingIdRef.current = note._id;
    editingContentRef.current = note.content;
    originalEditingContentRef.current = note.content;
    savedEditingContentRef.current = note.content;
    setEditingId(note._id);
    setEditingContent(note.content);
    setEditingStatus('saved');
  };

  const handleCancelEditing = async (noteId) => {
    if (editSaveTimerRef.current) clearTimeout(editSaveTimerRef.current);
    try {
      await saveEditedNote(noteId, originalEditingContentRef.current);
      editingIdRef.current = null;
      editingContentRef.current = '';
      setEditingId(null);
      setEditingContent('');
      setEditingStatus('saved');
    } catch (saveError) {
      setError(saveError.message || 'Unable to restore this note.');
    }
  };

  const handlePin = async (note) => {
    setWorkingNoteId(note._id);
    setError('');
    setCanRetryLoad(false);
    try {
      const updatedNote = await setNotePinned(note._id, !note.pinned);
      setNotes((current) => sortNotes(current.map((item) => item._id === note._id ? updatedNote : item)));
    } catch (pinError) {
      setError(pinError.message || 'Unable to update this note.');
    } finally {
      setWorkingNoteId(null);
    }
  };

  const handleDelete = async (noteId) => {
    setWorkingNoteId(noteId);
    setError('');
    setCanRetryLoad(false);
    try {
      await deleteNote(noteId);
      setNotes((current) => current.filter((note) => note._id !== noteId));
      if (editingId === noteId) {
        editingIdRef.current = null;
        editingContentRef.current = '';
        setEditingId(null);
      }
      if (draftNoteIdRef.current === noteId) {
        if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
        draftNoteIdRef.current = null;
        savedDraftContentRef.current = '';
        draftRef.current = '';
        setDraft('');
        setDraftStatus('idle');
      }
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete this note.');
    } finally {
      setWorkingNoteId(null);
    }
  };

  return (
    <section className="notes-panel" aria-label="Important Notes">
      <div className="notes-panel-header">
        <div className="notes-panel-heading">
          <Lightbulb size={19} aria-hidden="true" />
          <h2>Important Notes</h2>
        </div>
        <span className="note-save-feedback" role="status" aria-live="polite">
          {draftStatus === 'pending' ? 'Changes pending' : draftStatus === 'saving' ? 'Saving...' : draftStatus === 'saved' ? 'Saved automatically' : draftStatus === 'error' ? 'Save failed' : ''}
        </span>
      </div>

      <form className="note-compose" onSubmit={handleCreate}>
        <label className="sr-only" htmlFor="notes-page-draft">
          Write a note
        </label>
        <textarea
          id="notes-page-draft"
          value={draft}
          onChange={handleDraftChange}
          onBlur={flushDraft}
          placeholder="Write something you want to remember..."
          maxLength={MAX_NOTE_LENGTH}
          rows={3}
          disabled={isSaving}
        />
        <button className="btn-primary note-save-button" type="submit" disabled={!draft.trim() || isSaving}>
          {isSaving ? <LoaderCircle size={15} className="notes-spinner" /> : <Save size={15} />}
          <span>{isSaving ? 'Saving...' : 'Save Note'}</span>
        </button>
      </form>

      {error && (
        <div className="notes-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
          {canRetryLoad && <button type="button" onClick={retryLoadNotes}>Retry</button>}
        </div>
      )}

      {isLoading ? (
        <div className="notes-state" role="status">
          <LoaderCircle size={18} className="notes-spinner" />
          <span>Loading notes...</span>
        </div>
      ) : notes.length === 0 ? (
        !error && <p className="notes-empty">No notes yet. Save a thought to keep it close.</p>
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <article className={`note-card ${note.pinned ? 'note-card-pinned' : ''}`} key={note._id}>
              {editingId === note._id ? (
                <form onSubmit={(event) => handleEdit(event, note._id)} className="note-edit-form">
                  <textarea
                    aria-label="Edit note"
                    value={editingContent}
                    onChange={(event) => handleEditingChange(note._id, event)}
                    onBlur={() => {
                      if (editSaveTimerRef.current) clearTimeout(editSaveTimerRef.current);
                      editSaveRef.current(note._id, editingContentRef.current).catch(() => {});
                    }}
                    maxLength={MAX_NOTE_LENGTH}
                    rows={4}
                    autoFocus
                  />
                  <div className="note-edit-actions">
                    <span className="note-save-feedback" role="status" aria-live="polite">
                      {editingStatus === 'saving' ? 'Saving...' : editingStatus === 'saved' ? 'Saved' : editingStatus === 'error' ? 'Save failed' : ''}
                    </span>
                    <button className="note-action-button" type="submit" disabled={!editingContent.trim() || workingNoteId === note._id}>
                      <Save size={14} /> Save
                    </button>
                    <button
                      className="note-action-button"
                      type="button"
                      onClick={() => handleCancelEditing(note._id)}
                    >
                      <X size={14} /> Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="note-card-content">{note.content}</p>
                  <div className="note-card-footer">
                    <span className="note-card-date">
                      {new Date(note.updatedAt || note.createdAt).toLocaleDateString()}
                    </span>
                    <div className="note-card-actions">
                      <button
                        type="button"
                        className="note-action-button"
                        onClick={() => handlePin(note)}
                        disabled={workingNoteId === note._id || Boolean(editingId)}
                        aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                        title={note.pinned ? 'Unpin note' : 'Pin note'}
                      >
                        {note.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                      </button>
                      <button
                        type="button"
                        className="note-action-button"
                        onClick={() => handleStartEditing(note)}
                        disabled={workingNoteId === note._id || Boolean(editingId)}
                        aria-label="Edit note"
                        title="Edit note"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="note-action-button note-delete-button"
                        onClick={() => handleDelete(note._id)}
                        disabled={workingNoteId === note._id || Boolean(editingId)}
                        aria-label="Delete note"
                        title="Delete note"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
