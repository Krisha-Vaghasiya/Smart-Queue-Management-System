
import api from './api';

export const signup = async (payload) =>
  (await api.post('/auth/signup', payload)).data;

export const login = async (email, password) =>
  (await api.post('/auth/login', { email, password })).data;

export const me = async () =>
  (await api.get('/auth/me')).data;

export const logout = async () =>
  (await api.post('/auth/logout')).data;

export const createStaff = async (payload) =>
  (await api.post('/auth/users', payload)).data;

// Request password reset email
export const forgotPassword = async (email) =>
  (await api.post('/auth/forgot-password', { email })).data;

// Reset password using email token
export const resetPassword = async (token, password) =>
  (await api.post('/auth/reset-password', { token, password })).data;

export const googleLogin = async (credential) =>
  (await api.post('/auth/google', { credential })).data;
