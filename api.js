import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',// FastAPI backend URL
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to attach JWT token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
