import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import {
  isPushSupported,
  getNotificationPermission,
  getCurrentPushSubscription,
  subscribeUserToPush,
  unsubscribeUserFromPush,
  getNotifications as apiGetNotifications,
  getUnreadNotificationCount as apiGetUnreadCount,
  markNotificationAsRead as apiMarkAsRead,
  markAllNotificationsAsRead as apiMarkAllAsRead,
  deleteNotification as apiDeleteNotification,
  getNotificationPreferences as apiGetPreferences,
  updateNotificationPreferences as apiUpdatePreferences,
  sendTestPush as apiSendTestPush,
  getRegisteredDevices as apiGetDevices,
} from '../services/pushNotificationService';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [preferences, setPreferences] = useState(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] = useState('default');
  const [devices, setDevices] = useState([]);
  const [error, setError] = useState(null);

  const supported = isPushSupported();

  // Check current permission and active subscription
  const refreshPushStatus = useCallback(async () => {
    if (!supported) {
      setPermission('unsupported');
      setIsSubscribed(false);
      return;
    }

    const perm = getNotificationPermission();
    setPermission(perm);

    if (perm === 'granted') {
      try {
        const sub = await getCurrentPushSubscription();
        setIsSubscribed(Boolean(sub));
      } catch {
        setIsSubscribed(false);
      }
    } else {
      setIsSubscribed(false);
    }
  }, [supported]);

  // Fetch unread count
  const refreshUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      const count = await apiGetUnreadCount();
      setUnreadCount(count);
    } catch {
      // Ignore polling errors silently
    }
  }, [user]);

  // Fetch recent notifications
  const refreshNotifications = useCallback(async (page = 1, limit = 20) => {
    if (!user) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    try {
      const data = await apiGetNotifications(page, limit);
      if (data && data.notifications) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Fetch preferences
  const refreshPreferences = useCallback(async () => {
    if (!user) return;
    try {
      const prefs = await apiGetPreferences();
      setPreferences(prefs);
    } catch {
      // Ignore
    }
  }, [user]);

  // Fetch registered devices
  const refreshDevices = useCallback(async () => {
    if (!user) return;
    try {
      const devList = await apiGetDevices();
      setDevices(devList);
    } catch {
      // Ignore
    }
  }, [user]);

  // On mount or user change, load notification data & status
  useEffect(() => {
    if (user) {
      refreshPushStatus();
      refreshUnreadCount();
      refreshNotifications();
      refreshPreferences();
      refreshDevices();
    } else {
      setNotifications([]);
      setUnreadCount(0);
      setPreferences(null);
      setDevices([]);
      setIsSubscribed(false);
    }
  }, [user, refreshPushStatus, refreshUnreadCount, refreshNotifications, refreshPreferences, refreshDevices]);

  // Periodic polling for unread notifications (every 45s) when logged in
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      refreshUnreadCount();
    }, 45000);
    return () => clearInterval(interval);
  }, [user, refreshUnreadCount]);

  // Actions
  const markAsRead = async (notificationId) => {
    try {
      await apiMarkAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, read: true, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await apiMarkAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true, readAt: new Date().toISOString() })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const removeNotification = async (notificationId) => {
    try {
      await apiDeleteNotification(notificationId);
      const target = notifications.find((n) => n._id === notificationId);
      if (target && !target.read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      setNotifications((prev) => prev.filter((n) => n._id !== notificationId));
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const subscribe = async (deviceLabel) => {
    try {
      const res = await subscribeUserToPush(deviceLabel);
      setIsSubscribed(true);
      setPermission('granted');
      await refreshDevices();
      return res;
    } catch (err) {
      setPermission(getNotificationPermission());
      throw err;
    }
  };

  const unsubscribe = async () => {
    try {
      await unsubscribeUserFromPush();
      setIsSubscribed(false);
      await refreshDevices();
    } catch (err) {
      throw err;
    }
  };

  const savePreferences = async (newPrefs) => {
    const updated = await apiUpdatePreferences(newPrefs);
    setPreferences(updated);
    return updated;
  };

  const sendTest = async () => {
    const res = await apiSendTestPush();
    await refreshNotifications();
    return res;
  };

  const value = {
    notifications,
    unreadCount,
    loading,
    error,
    preferences,
    isSubscribed,
    permission,
    devices,
    isSupported: supported,
    refreshPushStatus,
    refreshNotifications,
    refreshUnreadCount,
    refreshPreferences,
    refreshDevices,
    markAsRead,
    markAllAsRead,
    removeNotification,
    subscribe,
    unsubscribe,
    savePreferences,
    sendTest,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
