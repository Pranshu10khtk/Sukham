/**
 * Push Notification & Service Worker Helper Service for Sukham
 */

import axios from 'axios';
import { API_BASE_URL, getAuthHeaders } from './apiConfig';

const API_BASE = `${API_BASE_URL}/notifications`;

/**
 * Converts VAPID Base64 public key string to a Uint8Array required by PushManager
 */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Checks if browser supports Web Push and Notifications
 */
export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/**
 * Get current browser notification permission state: 'default' | 'granted' | 'denied'
 */
export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * Registers the service worker (/sw.js)
 */
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });

    // Check for updates periodically
    registration.update().catch(() => {});
    return registration;
  } catch (error) {
    console.error('[PWA] Service Worker registration failed:', error.message);
    return null;
  }
}

/**
 * Fetch VAPID public key from the backend API
 */
export async function fetchVapidPublicKey() {
  const res = await axios.get(`${API_BASE}/vapid-public-key`, { withCredentials: true });
  return res.data?.publicKey || '';
}

/**
 * Checks if the current browser/device has an active push subscription
 */
export async function getCurrentPushSubscription() {
  if (!isPushSupported()) return null;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    return subscription;
  } catch (error) {
    console.warn('[Push] Error getting current subscription:', error.message);
    return null;
  }
}

/**
 * Request notification permission and subscribe browser to push service
 */
export async function subscribeUserToPush(deviceLabel = 'Browser') {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported in this browser.');
  }

  // 1. Request notification permission from user
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notification permission was denied. Please allow notifications in your browser settings.'
        : 'Notification permission was dismissed.'
    );
  }

  // 2. Fetch VAPID public key from backend
  const vapidPublicKey = await fetchVapidPublicKey();
  if (!vapidPublicKey) {
    throw new Error('Backend VAPID public key is not configured.');
  }

  // 3. Register service worker and subscribe via PushManager
  const registration = await navigator.serviceWorker.ready;
  const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

  // Check if an existing subscription is already present
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
  }

  // 4. Send subscription to backend to register for current user
  const response = await axios.post(
    `${API_BASE}/subscribe`,
    {
      subscription: subscription.toJSON(),
      deviceLabel,
    },
    { withCredentials: true, headers: getAuthHeaders() }
  );

  return { subscription, data: response.data };
}

/**
 * Unsubscribes current browser from push notifications
 */
export async function unsubscribeUserFromPush() {
  if (!isPushSupported()) return false;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      // 1. Remove from backend database
      try {
        await axios.post(
          `${API_BASE}/unsubscribe`,
          { endpoint: subscription.endpoint },
          { withCredentials: true, headers: getAuthHeaders() }
        );
      } catch (err) {
        console.warn('[Push] Error removing subscription from server:', err.message);
      }

      // 2. Unsubscribe browser push manager
      await subscription.unsubscribe();
      return true;
    }
    return false;
  } catch (error) {
    console.error('[Push] Failed to unsubscribe:', error.message);
    throw error;
  }
}

/**
 * Notifications API Client methods
 */
export async function getNotifications(page = 1, limit = 20) {
  const res = await axios.get(`${API_BASE}?page=${page}&limit=${limit}`, {
    withCredentials: true,
    headers: getAuthHeaders(),
  });
  return res.data;
}

export async function getUnreadNotificationCount() {
  const res = await axios.get(`${API_BASE}/unread-count`, {
    withCredentials: true,
    headers: getAuthHeaders(),
  });
  return res.data?.count || 0;
}

export async function markNotificationAsRead(notificationId) {
  const res = await axios.patch(
    `${API_BASE}/${notificationId}/read`,
    {},
    { withCredentials: true, headers: getAuthHeaders() }
  );
  return res.data;
}

export async function markAllNotificationsAsRead() {
  const res = await axios.patch(
    `${API_BASE}/read-all`,
    {},
    { withCredentials: true, headers: getAuthHeaders() }
  );
  return res.data;
}

export async function deleteNotification(notificationId) {
  const res = await axios.delete(`${API_BASE}/${notificationId}`, {
    withCredentials: true,
    headers: getAuthHeaders(),
  });
  return res.data;
}

export async function getNotificationPreferences() {
  const res = await axios.get(`${API_BASE}/preferences`, {
    withCredentials: true,
    headers: getAuthHeaders(),
  });
  return res.data?.preferences;
}

export async function updateNotificationPreferences(preferences) {
  const res = await axios.put(`${API_BASE}/preferences`, preferences, {
    withCredentials: true,
    headers: getAuthHeaders(),
  });
  return res.data?.preferences;
}

export async function sendTestPush() {
  const res = await axios.post(
    `${API_BASE}/test`,
    {},
    { withCredentials: true, headers: getAuthHeaders() }
  );
  return res.data;
}

export async function getRegisteredDevices() {
  const res = await axios.get(`${API_BASE}/subscriptions`, {
    withCredentials: true,
    headers: getAuthHeaders(),
  });
  return res.data?.subscriptions || [];
}
