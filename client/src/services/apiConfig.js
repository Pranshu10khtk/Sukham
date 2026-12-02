/**
 * Canonical Backend API Configuration for Sukham
 *
 * Normalizes `import.meta.env.VITE_API_URL` to ensure consistent API requests
 * in both local development and production deployments (e.g. Vercel frontend + Render backend).
 */

const AUTH_TOKEN_STORAGE_KEY = 'sukham_auth_token';

function isLocalhostHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

export function getApiBaseUrl() {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

  if (!envUrl) {
    return '/api';
  }

  // When testing locally from a mobile device on the same LAN (e.g. http://192.168.x.x:5173),
  // localhost in VITE_API_URL would point to the phone itself; route through Vite's /api proxy instead.
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const browserHost = window.location.hostname;
    if (!isLocalhostHost(browserHost) && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/api)?$/i.test(envUrl)) {
      return '/api';
    }
  }

  // If already ends with /api (e.g. "http://localhost:5000/api", "https://sukham-1.onrender.com/api", or "/api")
  if (envUrl.endsWith('/api')) {
    return envUrl;
  }

  // If provided as a base origin (e.g. "http://localhost:5000" or "https://sukham-1.onrender.com"), append /api
  return `${envUrl}/api`;
}

export const API_BASE_URL = getApiBaseUrl();

export function getAuthToken() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  if (typeof window === 'undefined' || !window.localStorage || !token) return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota / private-mode write errors
  }
}

export function clearAuthToken() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getAuthHeaders(extraHeaders = {}) {
  const token = getAuthToken();
  return token
    ? {
        ...extraHeaders,
        Authorization: `Bearer ${token}`,
      }
    : { ...extraHeaders };
}
