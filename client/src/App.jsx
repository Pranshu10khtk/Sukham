import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { TaskProvider } from './context/taskContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import AppLayout from './layouts/AppLayout';

// Public Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';

// Dashboard & Task Management Views
import Dashboard from './pages/Dashboard';
import MyDay from './pages/myDay';
import AllTasks from './pages/AllTasks';
import Upcoming from './pages/Upcoming';
import Completed from './pages/Completed';
import Categories from './pages/Categories';
import CategoryPage from './pages/CategoryPage';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Notes from './pages/Notes';

import './index.css';

export default function App() {
  return (
    <TaskProvider>
      <Routes>
        {/* Public Landing Page */}
        <Route path="/" element={<Landing />} />

        {/* Public Authentication Pages (redirect to /dashboard if logged in) */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <Login />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/signup"
          element={
            <PublicOnlyRoute>
              <Signup />
            </PublicOnlyRoute>
          }
        />

        {/* Protected Dashboard & Task Routes (requires authentication) */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          {/* /dashboard -> Main Dashboard Overview */}
          <Route index element={<Dashboard />} />
          <Route path="my-day" element={<MyDay />} />
          <Route path="tasks" element={<AllTasks />} />
          <Route path="upcoming" element={<Upcoming />} />
          <Route path="completed" element={<Completed />} />
          <Route path="notes" element={<Notes />} />
          <Route path="categories" element={<Categories />} />
          <Route path="categories/:categoryName" element={<CategoryPage />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Backward Compatibility Redirects */}
        <Route path="/my-day" element={<Navigate to="/dashboard/my-day" replace />} />
        <Route path="/tasks" element={<Navigate to="/dashboard/tasks" replace />} />
        <Route path="/upcoming" element={<Navigate to="/dashboard/upcoming" replace />} />
        <Route path="/completed" element={<Navigate to="/dashboard/completed" replace />} />
        <Route path="/notes" element={<Navigate to="/dashboard/notes" replace />} />
        <Route
          path="/categories/:categoryName"
          element={<Navigate to="/dashboard/categories/:categoryName" replace />}
        />
        <Route path="/profile" element={<Navigate to="/dashboard/profile" replace />} />
        <Route path="/settings" element={<Navigate to="/dashboard/settings" replace />} />

        {/* Catch-all redirect to Landing */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </TaskProvider>
  );
}
