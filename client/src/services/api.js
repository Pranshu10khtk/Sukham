import { API_BASE_URL, getAuthHeaders } from './apiConfig';

/**
 * Check backend health & database connectivity
 */
export async function getHealthStatus() {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
      credentials: 'include',
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Health check failed with status ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    const isNetworkError =
      error?.name === 'TypeError' ||
      /failed to fetch|networkerror|load failed/i.test(error?.message || '');

    if (isNetworkError) {
      throw new Error('Unable to connect to backend server. Please verify the backend service is running and accessible.');
    }
    throw new Error(error.message || 'Unable to connect to backend server');
  }
}
