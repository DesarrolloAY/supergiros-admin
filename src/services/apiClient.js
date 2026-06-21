import axios from 'axios';

// La URL de tu Ingress de Kubernetes o NodePort
const API_URL = 'http://tu-ingress-o-nodeport-ip:puerto';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Interceptor para el token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('supergiros_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Funciones directas
export const listarTransacciones = () => api.get('/giros');
export const registrarGiro = (datos) => api.post('/giros', datos);
export const buscarClientePorDni = (dni) => api.get(`/clientes/${dni}`);