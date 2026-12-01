import React from 'react';
import { Lightbulb } from 'lucide-react';
import NotesPanel from '../components/NotesPanel';

export default function Notes() {
  return (
    <div className="view-page notes-page-view">
      <header className="view-header">
        <div className="view-title-group">
          <div className="view-icon-badge" style={{ backgroundColor: 'var(--bg-sage)', color: 'var(--forest-primary)' }}>
            <Lightbulb size={22} />
          </div>
          <div>
            <h1 className="view-title">Notes</h1>
             
          </div>
        </div>
      </header>
      <NotesPanel />
    </div>
  );
}
