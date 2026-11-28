import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  getCurrentUser,
  login as loginService,
  signup as signupService,
  logout as logoutService,
  verifyTwoFactorLogin,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check current session from /api/auth/me on startup
  const fetchCurrentUser = useCallback(async () => {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  // Authenticate user with credentials & update context
  const login = async (credentials) => {
    const response = await loginService(credentials);
    if (response.requiresTwoFactor) {
      // 2FA challenge required; user is not yet fully authenticated
      return response;
    }
    const loggedInUser = response.user || response;
    setUser(loggedInUser);
    return response;
  };

  // Complete Two-Factor Authentication login challenge
  const completeTwoFactorLogin = async ({ tempToken, code }) => {
    const response = await verifyTwoFactorLogin({ tempToken, code });
    const loggedInUser = response.user || response;
    setUser(loggedInUser);
    return response;
  };

  // Register new user & update context
  const register = async (userData) => {
    const response = await signupService(userData);
    const registeredUser = response.user || response;
    setUser(registeredUser);
    return response;
  };

  // Alias signup to register to support both naming patterns
  const signup = register;

  // Destroy session and reset state
  const logout = async () => {
    await logoutService();
    setUser(null);
  };

  const value = {
    user,
    setUser,
    loading,
    isAuthenticated: Boolean(user),
    login,
    completeTwoFactorLogin,
    register,
    signup,
    logout,
    fetchCurrentUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { AuthContext };
export default AuthContext;
