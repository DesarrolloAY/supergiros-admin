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
        title: '¡Bienvenido a SuperGiros!',
        text: 'Conexión segura establecida',
        showConfirmButton: false,
        timer: 1500,
        background: '#ffffff',
        color: '#1e3c72'
      });

      setTimeout(() => navigate('/dashboard'), 1500);

    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Acceso Denegado',
        text: error.response?.data?.mensaje || 'Usuario o contraseña incorrectos',
        confirmButtonColor: '#ff512f'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-glass-card">
        <div className="login-header">
          <img src="/logo.jpg" alt="SuperGiros Logo" className="brand-logo" />
          <h2>Portal Administrativo</h2>
          <p>Ingresa tus credenciales para continuar</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <div className="input-group">
            <label>Usuario</label>
            <input 
              type="text" 
              placeholder="Ej. admin" 
              required
              autoComplete="off"
              onChange={(e) => setCredentials({...credentials, username: e.target.value})}
            />
          </div>

          <div className="input-group">
            <label>Contraseña</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              required
              onChange={(e) => setCredentials({...credentials, password: e.target.value})}
            />
          </div>

          <button type="submit" className={`submit-btn ${loading ? 'loading' : ''}`} disabled={loading}>
            {loading ? <span className="loader"></span> : 'Iniciar Sesión'}
          </button>
        </form>
        
        <div className="login-footer">
          <p>SuperGiros Transfer © 2026</p>
        </div>
      </div>
    </div>
  );
};

export default Login;