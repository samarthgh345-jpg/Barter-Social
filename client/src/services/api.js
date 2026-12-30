import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const TOKEN_KEY = 'barter_social_token';

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Allow callers to handle 401 cleanly
    return Promise.reject(error);
  }
);

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (API_URL.startsWith('http') ? API_URL.replace(/\/api\/?$/, '') : window.location.origin);

export default api;
