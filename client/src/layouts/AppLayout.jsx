import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import TaskEditModal from '../components/TaskEditModal';
import { useTasks } from '../context/taskContext';
import { CheckCircle2, X } from 'lucide-react';

export default function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const {
    tasks,
    isLoading,
    error,
    successMessage,
    clearSuccess,
    editingTask,
    isEditModalOpen,
    closeEditModal,
    updateTask,
  } = useTasks();

  const handleSaveEdit = async (id, updates) => {
    await updateTask(id, updates);
  };

  return (
    <div className="sukham-app-layout">
      {/* Persistent Sidebar Navigation */}
      <Sidebar
        tasks={tasks}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="sukham-main-area">
        {/* Top Header */}
        <Header
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          serverStatus={error ? 'error' : isLoading ? 'connecting' : 'connected'}
        />

        {/* View Main Content Area */}
        <main className="dashboard-container">
          {/* Subtle success feedback banner */}
          {successMessage && (
            <div className="success-banner" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>{successMessage}</span>
              </div>
              <button
                type="button"
                className="close-banner-btn"
                onClick={clearSuccess}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Render Active View */}
          <Outlet />
        </main>

        {/* Calm Footer */}
        <footer className="sukham-footer">
          <p>Sukham — A mindful task manager. Take a breath. You are doing well. ♡</p>
        </footer>
      </div>

      {/* Reusable Task Edit Modal */}
      <TaskEditModal
        task={editingTask}
        isOpen={isEditModalOpen}
        onClose={closeEditModal}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
