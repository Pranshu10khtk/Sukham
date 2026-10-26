/**
 * API Service for Sukham
 * Uses relative URL path to leverage Vite proxy in development (/api -> http://localhost:5000/api)
 */

export const getHealthStatus = async () => {
  const response = await fetch('/api/health', {
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Server returned HTTP ${response.status} (${response.statusText})`);
  }

  return response.json();
};
