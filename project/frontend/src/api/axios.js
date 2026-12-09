import axios from 'axios';

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://nexuserp-api-eqc7.onrender.com/api'
  : 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || DEFAULT_API_URL,
});

// Add a request interceptor to add the JWT token to requests
api.interceptors.request.use(
  (config) => {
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
