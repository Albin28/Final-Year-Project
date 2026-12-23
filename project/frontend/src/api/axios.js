import axios from 'axios';

export const CLOUD_API_URL = 'https://nexuserp-api-eqc7.onrender.com/api';
export const LOCAL_API_URL = 'http://127.0.0.1:8000/api';
const STORAGE_KEY = 'nexuserp_api_url';

export function getApiBaseUrl() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && saved.trim()) return saved.trim();
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  return import.meta.env.PROD ? CLOUD_API_URL : LOCAL_API_URL;
}

export function setApiBaseUrl(url) {
  if (!url || !url.trim()) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, url.trim().replace(/\/+$/, ''));
  }
  api.defaults.baseURL = getApiBaseUrl();
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
});

// Add a request interceptor to add the JWT token to requests
api.interceptors.request.use(
  (config) => {
    config.baseURL = getApiBaseUrl();
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
