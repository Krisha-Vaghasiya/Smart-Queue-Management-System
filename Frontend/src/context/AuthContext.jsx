
import React, { createContext, useState, useContext, useEffect } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Check whether a valid login session exists.
  const checkUserAuth = async () => {
    const token = localStorage.getItem('qtrack_token');

    if (!token) {
      setUser(null);
      setIsAuthenticated(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      return;
    }

    try {
      setIsLoadingAuth(true);

      const currentUser = await authService.me();

      setUser(currentUser);
      setIsAuthenticated(true);
      setAuthError(null);
    } catch (error) {
      console.error('Authentication check failed:', error);

      localStorage.removeItem('qtrack_token');
      setUser(null);
      setIsAuthenticated(false);
      setAuthError(null);
    } finally {
      setIsLoadingAuth(false);
      setAuthChecked(true);
    }
  };

  // Check authentication when the application starts.
  useEffect(() => {
    checkUserAuth();
  }, []);

  // Login using the local backend.
  const login = async (email, password) => {
    const response = await authService.login(email, password);

    localStorage.setItem('qtrack_token', response.token);

    await checkUserAuth();

    return response;
  };

  // Login using Google.
const googleLogin = async (credential) => {
  const response = await authService.googleLogin(credential);

  localStorage.setItem('qtrack_token', response.token);

  await checkUserAuth();

  return response;
};
  // Register a new patient.
  const signup = async (payload) => {
    return await authService.signup(payload);
  };

  // Logout the current user.
  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout API error:', error);
    }

    localStorage.removeItem('qtrack_token');
    setUser(null);
    setIsAuthenticated(false);
    setAuthError(null);
    window.location.href = '/login';
  };

  const navigateToLogin = () => {
    window.location.href = '/login';
  };

  const checkAppState = checkUserAuth;

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated,
        isLoadingAuth,
        isLoadingPublicSettings,
        authError,
        authChecked,
        login,
        googleLogin,
        signup,
        logout,
        navigateToLogin,
        checkUserAuth,
        checkAppState,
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
