import axios from 'axios';

const apiClient = axios.create({
  // Usa la URL que te dio minikube (siempre verifica que la terminal esté abierta)
  baseURL: 'http://127.0.0.1:55669', 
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