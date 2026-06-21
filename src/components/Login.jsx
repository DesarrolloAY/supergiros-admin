// src/components/Login.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import apiClient from '../services/apiClient';
import './Login.css';

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await apiClient.post('/api/Auth/login', credentials);
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('role', response.data.role); 

      Swal.fire({
        icon: 'success',
        title: '¡Bienvenido!',
        text: 'Acceso autorizado',
        showConfirmButton: false,
        timer: 1500
      });

      setTimeout(() => navigate('/dashboard'), 1500);

    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Acceso Denegado',
        text: error.response?.data?.mensaje || 'Usuario o contraseña incorrectos'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <form className="login-card" onSubmit={handleLogin}>
        <img src="/logo.jpg" alt="SuperGiros Logo" className="logo" />
        <h2>Iniciar Sesión</h2>
        <input 
          type="text" placeholder="Usuario" required
          onChange={(e) => setCredentials({...credentials, username: e.target.value})}
        />
        <input 
          type="password" placeholder="Contraseña" required
          onChange={(e) => setCredentials({...credentials, password: e.target.value})}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Validando...' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
};

export default Login;