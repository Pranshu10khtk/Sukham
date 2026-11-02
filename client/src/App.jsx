import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { TaskProvider } from './context/taskContext';
import AppLayout from './layouts/AppLayout';
import MyDay from './pages/myDay';
import Upcoming from './pages/Upcoming';
import AllTasks from './pages/AllTasks';
import Completed from './pages/Completed';
import CategoryPage from './pages/CategoryPage';
import './index.css';

export default function App() {
  return (
    <BrowserRouter>
      <TaskProvider>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Navigate to="/my-day" replace />} />
            <Route path="my-day" element={<MyDay />} />
            <Route path="upcoming" element={<Upcoming />} />
            <Route path="tasks" element={<AllTasks />} />
            <Route path="completed" element={<Completed />} />
            <Route path="categories/:categoryName" element={<CategoryPage />} />
            <Route path="*" element={<Navigate to="/my-day" replace />} />
          </Route>
        </Routes>
      </TaskProvider>
    </BrowserRouter>
  );
}
