import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, getToken, setToken, removeToken } from '../config/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('portpass_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authChecking, setAuthChecking] = useState(true);
  const [loading, setLoading] = useState(false);

  const verifySession = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setCurrentUser(null);
      setAuthChecking(false);
      return;
    }

    try {
      const res = await authApi.getMe();
      if (res && res.user && res.user.role === 'admin') {
        setCurrentUser(res.user);
        try {
          localStorage.setItem('portpass_admin_user', JSON.stringify(res.user));
        } catch {}
      } else {
        // Non-admin or invalid user
        setCurrentUser(null);
        removeToken();
        try {
          localStorage.removeItem('portpass_admin_user');
        } catch {}
      }
    } catch (err) {
      console.warn('Session verification failed:', err.message);
      setCurrentUser(null);
      removeToken();
      try {
        localStorage.removeItem('portpass_admin_user');
      } catch {}
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      const user = res.user;

      if (!user || user.role !== 'admin') {
        removeToken();
        throw new Error('Access denied. This portal is restricted to Port Administrators only.');
      }

      setCurrentUser(user);
      try {
        localStorage.setItem('portpass_admin_user', JSON.stringify(user));
      } catch {}

      setLoading(false);
      return { success: true, user };
    } catch (err) {
      setLoading(false);
      removeToken();
      const msg = err.message || 'Authentication failed. Please check your credentials.';
      return { success: false, message: msg };
    }
  };

  const updateUserProfile = async (profileData) => {
    try {
      const res = await authApi.updateMe(profileData);
      const updatedUser = res?.user || res;
      if (updatedUser) {
        setCurrentUser(updatedUser);
        try {
          localStorage.setItem('portpass_admin_user', JSON.stringify(updatedUser));
        } catch {}
      }
      return { success: true, user: updatedUser };
    } catch (err) {
      const msg = err.message || 'Failed to update administrator profile.';
      return { success: false, message: msg };
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {}
    setCurrentUser(null);
    removeToken();
    try {
      localStorage.removeItem('portpass_admin_user');
    } catch {}
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        authChecking,
        loading,
        login,
        logout,
        verifySession,
        updateUserProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
