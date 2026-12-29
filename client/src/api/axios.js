import axios from 'axios';

// Empty in local development (the Vite proxy handles /api).
// On Vercel it is the Render address, set as VITE_API_URL.
const API_ROOT = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: `${API_ROOT}/api`
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/google');

    // An expired or invalid token must not leave the app stuck on error
    // messages. Clear the saved session and ask the user to log in again.
    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default api;