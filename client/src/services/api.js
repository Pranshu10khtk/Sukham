const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

/**
 * Check backend health & database connectivity
 */
export async function getHealthStatus() {
  try {
    const res = await fetch(`${API_BASE}/health`, {
      headers: { Accept: 'application/json' },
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
      throw new Error('Unable to connect to backend server. Please verify Express is running on port 5000.');
    }
    throw new Error(error.message || 'Unable to connect to backend server');
  }
}
