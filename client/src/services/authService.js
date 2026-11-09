const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const AUTH_ENDPOINT = `${API_BASE}/auth`;

/**
 * Register a new user with email & password
 * @param {Object} userData - { name, username, email, password }
 */
export async function signup(userData) {
  try {
    const res = await fetch(`${AUTH_ENDPOINT}/signup`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(userData),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || 'Signup failed. Please try again.');
    }

    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server for signup');
  }
}

/**
 * Alias for signup to support both register and signup naming conventions
 */
export const register = signup;

/**
 * Authenticate user with email and password
 * @param {Object} credentials - { email, password }
 */
export async function login(credentials) {
  try {
    const res = await fetch(`${AUTH_ENDPOINT}/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || 'Login failed. Please check your credentials.');
    }

    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server for login');
  }
}

let inFlightMePromise = null;

/**
 * Fetch current authenticated user from server session (/api/auth/me)
 * Uses in-flight deduplication to avoid redundant concurrent requests
 */
export async function getCurrentUser() {
  if (inFlightMePromise) {
    return inFlightMePromise;
  }

  inFlightMePromise = (async () => {
    try {
      const res = await fetch(`${AUTH_ENDPOINT}/me`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
      });

      if (!res.ok) {
        // 401 Unauthorized is the normal status for unauthenticated guests
        return null;
      }

      const data = await res.json();
      return data.user || null;
    } catch {
      return null;
    } finally {
      inFlightMePromise = null;
    }
  })();

  return inFlightMePromise;
}

/**
 * Destroy active server session and clear cookies
 */
export async function logout() {
  try {
    await fetch(`${AUTH_ENDPOINT}/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    // Continue even if server unreachable to reset frontend state
  }
}
