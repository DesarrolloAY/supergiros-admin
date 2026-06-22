// src/services/apiClient.js
import axios from 'axios';

// src/services/apiClient.js
const apiClient = axios.create({
  baseURL: 'http://127.0.0.1:54415', // Usa el puerto que te dio el túnel
  headers: {
    'Content-Type': 'application/json',
  }
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;