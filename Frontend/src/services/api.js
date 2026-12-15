import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('qtrack_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On an expired / invalid token, clear the session and return to login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('qtrack_token');
      localStorage.removeItem('qtrack_user');
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Google login
export const googleLogin = async (credential) =>
  (await api.post('/auth/google', { credential })).data;

export default api;