import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '');
export const isApiConfigured = Boolean(API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let onUnauthorizedCallback = null;

export const setUnauthorizedHandler = (cb) => {
  onUnauthorizedCallback = cb;
};

api.interceptors.request.use((config) => {
  if (!isApiConfigured) {
    return Promise.reject(
      new Error('Backend API URL is not configured. Set VITE_API_URL in your deployment environment.')
    );
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/me');

    if (status === 401 && !isAuthRoute && typeof onUnauthorizedCallback === 'function') {
      onUnauthorizedCallback();
    }

    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export default api;
