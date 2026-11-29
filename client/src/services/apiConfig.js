/**
 * Canonical Backend API Configuration for Sukham
 *
 * Normalizes `import.meta.env.VITE_API_URL` to ensure consistent API requests
 * in both local development and production deployments (e.g. Vercel frontend + Render backend).
 */

export function getApiBaseUrl() {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

  if (!envUrl) {
    return '/api';
  }

  // If already ends with /api (e.g. "http://localhost:5000/api", "https://sukham-1.onrender.com/api", or "/api")
  if (envUrl.endsWith('/api')) {
    return envUrl;
  }

  // If provided as a base origin (e.g. "http://localhost:5000" or "https://sukham-1.onrender.com"), append /api
  return `${envUrl}/api`;
}

export const API_BASE_URL = getApiBaseUrl();
