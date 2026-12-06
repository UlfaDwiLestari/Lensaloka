import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lensaloka_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const hasToken = Boolean(localStorage.getItem('lensaloka_token'));
      localStorage.removeItem('lensaloka_token');
      localStorage.removeItem('lensaloka_user');
      if (hasToken) {
        window.dispatchEvent(new CustomEvent('lensaloka:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
