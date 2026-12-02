import {
  API_BASE_URL,
  setAuthToken,
  clearAuthToken,
  getAuthHeaders,
} from './apiConfig';

const AUTH_ENDPOINT = `${API_BASE_URL}/auth`;
const TOTP_ENDPOINT = `${API_BASE_URL}/security/totp`;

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

    if (data.token) {
      setAuthToken(data.token);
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

    if (data.token && !data.requiresTwoFactor) {
      setAuthToken(data.token);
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
 * Retries on transient network disconnects (e.g. Render cold start or desktop launch handshake)
 */
export async function getCurrentUser(retriesLeft = 1) {
  if (inFlightMePromise) {
    return inFlightMePromise;
  }

  inFlightMePromise = (async () => {
    try {
      const res = await fetch(`${AUTH_ENDPOINT}/me`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders({
          Accept: 'application/json',
        }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          clearAuthToken();
        }
        // 401 Unauthorized is the normal status for unauthenticated guests (do not retry)
        return null;
      }

      const data = await res.json();
      return data.user || null;
    } catch {
      // Transient network failure (e.g. backend spin-up or network lag during desktop launch)
      if (retriesLeft > 0) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        inFlightMePromise = null;
        return getCurrentUser(retriesLeft - 1);
      }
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
  clearAuthToken();
  try {
    await fetch(`${AUTH_ENDPOINT}/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        Accept: 'application/json',
      }),
    });
  } catch {
    // Continue even if server unreachable to reset frontend state
  }
}

/**
 * Update authenticated user's profile information (name)
 * @param {Object} profileData - { name }
 */
export async function updateProfile(profileData) {
  try {
    const res = await fetch(`${AUTH_ENDPOINT}/profile`, {
      method: 'PUT',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify(profileData),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || 'Failed to update profile. Please try again.');
    }

    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server to update profile');
  }
}

/**
 * Change authenticated user's password
 * @param {Object} passwordData - { oldPassword, newPassword, confirmPassword }
 */
export async function changePassword(passwordData) {
  try {
    const res = await fetch(`${AUTH_ENDPOINT}/change-password`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify(passwordData),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || 'Failed to update password. Please try again.');
    }

    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server to update password');
  }
}

/**
 * Permanently delete authenticated user's account and associated data
 */
export async function deleteAccount() {
  try {
    const res = await fetch(`${AUTH_ENDPOINT}/delete-account`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders({
        Accept: 'application/json',
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || 'Failed to delete account. Please try again.');
    }

    clearAuthToken();
    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server to delete account');
  }
}

/**
 * Fetch 2FA status for the current authenticated user
 */
export async function getTwoFactorStatus() {
  try {
    const res = await fetch(`${TOTP_ENDPOINT}/status`, {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to fetch 2FA status');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server for 2FA status');
  }
}

/**
 * Request TOTP secret and QR code to initiate 2FA setup
 */
export async function setupTwoFactor() {
  try {
    const res = await fetch(`${TOTP_ENDPOINT}/setup`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to initiate 2FA setup');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server for 2FA setup');
  }
}

/**
 * Verify initial OTP code to confirm and enable 2FA
 * @param {string} code - 6-digit code from authenticator app
 */
export async function verifyTwoFactorSetup(code) {
  try {
    const res = await fetch(`${TOTP_ENDPOINT}/verify-setup`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify({ code: (code || '').trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to verify 2FA setup code');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server to verify 2FA code');
  }
}

/**
 * Cancel pending 2FA setup
 */
export async function cancelTwoFactorSetup() {
  try {
    const res = await fetch(`${TOTP_ENDPOINT}/cancel-setup`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
    });
    return await res.json().catch(() => ({}));
  } catch {
    return { success: false };
  }
}

/**
 * Verify 2FA challenge during login using TOTP code or recovery code
 * @param {Object} params - { tempToken, code }
 */
export async function verifyTwoFactorLogin({ tempToken, code }) {
  try {
    const res = await fetch(`${TOTP_ENDPOINT}/verify-login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tempToken, code: (code || '').trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Two-factor verification failed');
    }

    if (data.token) {
      setAuthToken(data.token);
    }

    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server to verify two-factor code');
  }
}

/**
 * Disable 2FA for authenticated user
 * @param {Object} params - { password, code }
 */
export async function disableTwoFactor({ password, code }) {
  try {
    const res = await fetch(`${TOTP_ENDPOINT}/disable`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify({ password, code: (code || '').trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to disable two-factor authentication');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server to disable 2FA');
  }
}

/**
 * Regenerate new recovery codes
 * @param {string} password - Current user password
 */
export async function regenerateRecoveryCodes(password) {
  try {
    const res = await fetch(`${TOTP_ENDPOINT}/recovery`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Failed to regenerate recovery codes');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Unable to connect to server to regenerate recovery codes');
  }
}
