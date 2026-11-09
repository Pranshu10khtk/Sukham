import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  getTasks,
  createTask as apiCreateTask,
  updateTask as apiUpdateTask,
  completeTask as apiCompleteTask,
  deleteTask as apiDeleteTask,
} from '../services/taskService';

export const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Edit Modal State
  const [editingTask, setEditingTask] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Success message auto-dismiss
  const showSuccess = useCallback((msg) => {
    setSuccessMessage(msg);
  }, []);

  const clearSuccess = useCallback(() => {
    setSuccessMessage(null);
  }, []);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => {
      setSuccessMessage(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [successMessage]);

  // Load all tasks from API
  const loadTasks = useCallback(async (isRetry = false) => {
    try {
      if (isRetry) {
        setIsRetrying(true);
      } else {
        setIsLoading(true);
      }
      setError(null);
      const data = await getTasks();
      setTasks(data);
    } catch (err) {
      setError(err.message || 'Unable to connect to the Sukham backend');
    } finally {
      setIsLoading(false);
      setIsRetrying(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadTasks(false);
    } else {
      setTasks([]);
      setIsLoading(false);
    }
  }, [user, loadTasks]);

  // Create Task
  const createTask = async (payload) => {
    const created = await apiCreateTask(payload);
    setTasks((prev) => [created, ...prev]);
    showSuccess(`Task "${created.title}" added peacefully.`);
    return created;
  };

  // Toggle Completion
  const toggleComplete = async (task) => {
    const isCurrentlyComplete = task.status === 'completed';
    const updated = await apiCompleteTask(task._id, !isCurrentlyComplete);
    setTasks((prev) =>
      prev.map((t) => (t._id === updated._id ? updated : t))
    );
    showSuccess(
      !isCurrentlyComplete
        ? 'Task completed! Wonderful focus.'
        : 'Task reopened as pending.'
    );
    return updated;
  };

  // Update Task
  const updateTask = async (id, updates) => {
    const updated = await apiUpdateTask(id, updates);
    setTasks((prev) =>
      prev.map((t) => (t._id === updated._id ? updated : t))
    );
    showSuccess('Task updated successfully.');
    return updated;
  };

  // Delete Task
  const deleteTask = async (id) => {
    await apiDeleteTask(id);
    setTasks((prev) => prev.filter((t) => t._id !== id));
    showSuccess('Task removed peacefully.');
  };

  // Modal actions
  const openEditModal = (task) => {
    setEditingTask(task);
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setEditingTask(null);
    setIsEditModalOpen(false);
  };

  const value = {
    tasks,
    isLoading,
    isRetrying,
    error,
    successMessage,
    showSuccess,
    clearSuccess,
    loadTasks,
    createTask,
    toggleComplete,
    updateTask,
    deleteTask,
    editingTask,
    isEditModalOpen,
    openEditModal,
    closeEditModal,
  };

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return context;
}

export default TaskContext;
