/* eslint-disable */
import { useState, useEffect } from 'react';
import { registrarGiro, buscarClientePorDni, iniciarSesion, listarTransacciones, actualizarFaseGiro, cancelarTransaccion } from './services/apiClient.js';

function App() {
  // 1. Estados
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('emision'); 

  const [remitente, setRemitente] = useState({ dni: '', nombres: '', celular: '' });
  const [destinatario, setDestinatario] = useState({ dni: '', nombres: '', sucursal: 'Cusco Central' });
  const [monto, setMonto] = useState('');
  const [procesando, setProcesando] = useState(false);

  const [transacciones, setTransacciones] = useState([]);
  const [modalConfig, setModalConfig] = useState({ isOpen: false, titulo: '', mensaje: '', accionConfirmar: null });

  // 2. Funciones Lógicas (Declaradas arriba para que existan en memoria)
  const cargarHistorial = async () => {
    try {
      const data = await listarTransacciones();
      setTransacciones(data);
    } catch (error) {
      console.error("Error cargando historial gRPC:", error);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const response = await iniciarSesion(loginForm.username, loginForm.password);
      if (response.isSuccess) {
        setIsLoggedIn(true);
        setUserRole(response.role);
      }
    } catch (error) {
      setLoginError(error.message || 'Error de conexión con Kubernetes.');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setIsLoggedIn(false);
    setUserRole('');
    setLoginForm({ username: '', password: '' });
  };

  const handleBuscarRemitente = async () => {
    if (remitente.dni.length === 8) {
      try {
        const respuesta = await buscarClientePorDni(remitente.dni);
        if (respuesta && respuesta.data) {
          const data = respuesta.data;
          const nombre = data.nombre || data.Nombre || '';
          const paterno = data.apellidopaterno || data.apellidoPaterno || '';
          const materno = data.apellidomaterno || data.apellidoMaterno || '';
          const celular = data.celular || data.Celular || '';
          
          const nombreCompleto = `${nombre} ${paterno} ${materno}`.trim();
          setRemitente((prev) => ({
            ...prev,
            nombres: nombreCompleto || prev.nombres,
            celular: celular || prev.celular
          }));
        }
      } catch (error) {
        console.log("Cliente nuevo détectado.");
      }
    }
  };

  const triggerEmitirGiroModal = (e) => {
    e.preventDefault();
    setModalConfig({
      isOpen: true,
      titulo: '⚠️ Confirmar Registro de Operación',
      mensaje: `¿Está seguro de registrar este giro por un monto de S/. ${monto} hacia la sucursal de ${destinatario.sucursal}?`,
      accionConfirmar: ejecutarEmisionGiro
    });
  };

  const ejecutarEmisionGiro = async () => {
    setProcesando(true);
    setModalConfig({ ...modalConfig, isOpen: false });
    try {
      const resultado = await registrarGiro({ remitente, destinatario, monto });
      if (resultado && resultado.isSuccess) {
        alert("¡Giro emitido de forma segura en Kubernetes!");
        setRemitente({ dni: '', nombres: '', celular: '' });
        setDestinatario({ dni: '', nombres: '', sucursal: 'Cusco Central' });
        setMonto('');
        cargarHistorial();
      }
    } catch (error) {
      alert(`Fallo en canal gRPC: ${error.message}`);
    } finally {
      setProcesando(false);
    }
  };

  const triggerCambiarFaseModal = (tx, nuevaFase, AppPhaseName) => {
    setModalConfig({
      isOpen: true,
      titulo: '🔄 Actualizar Fase de Rastreo',
      mensaje: `¿Desea cambiar el estado del giro ID #${tx.id || tx.Id} hacia la fase: "${AppPhaseName}"?`,
      accionConfirmar: async () => {
        setModalConfig({ ...modalConfig, isOpen: false });
        try {
          const id = tx.id !== undefined ? tx.id : tx.Id;
          await actualizarFaseGiro(id, tx, nuevaFase);
          cargarHistorial();
        } catch (error) {
          alert(`Error al actualizar: ${error.message}`);
        }
      }
    });
  };

  const triggerAnularModal = (id) => {
    setModalConfig({
      isOpen: true,
      titulo: '🚨 ANULAR TRANSACCIÓN FINANCIERA',
      mensaje: `¿Está seguro de desactivar por completo el giro #${id}? El estado de la fila en SQL Server pasará a ser Inactivo (0).`,
      accionConfirmar: async () => {
        setModalConfig({ ...modalConfig, isOpen: false });
        try {
          await cancelarTransaccion(id);
          cargarHistorial();
        } catch (error) {
          alert(`Error al cancelar: ${error.message}`);
        }
      }
    });
  };

  const mapearTextoFase = (faseValue) => {
    const valor = parseInt(faseValue);
    switch (valor) {
      case 0: return <span style={{ color: '#3b82f6', fontWeight: 'bold' }}>📋 Registrado</span>;
      case 1: return <span style={{ color: '#10b981', fontWeight: 'bold' }}>💳 Pagado (Niubiz)</span>;
      case 2: return <span style={{ color: '#f59e0b', fontWeight: 'bold' }}>🚚 En camino</span>;
      case 3: return <span style={{ color: '#059669', fontWeight: 'bold' }}>✅ Completado</span>;
      default: return 'Desconocido';
    }
  };

  // 3. Ciclos de Vida (Efectos puestos al final para evitar errores de hoisting)
  useEffect(() => {
    const token = localStorage.getItem('supergiros_token');
    const role = localStorage.getItem('supergiros_role');
    if (token && role) {
      setIsLoggedIn(true);
      setUserRole(role);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn && activeTab === 'historial') {
      cargarHistorial();
    }
  }, [activeTab, isLoggedIn]);

  if (!isLoggedIn) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContext: 'center', alignItems: 'center', backgroundColor: '#0f172a', fontFamily: 'sans-serif' }}>
        <form onSubmit={handleLoginSubmit} style={{ backgroundColor: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', width: '100%', maxWidth: '380px', margin: 'auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <img src="/logo.jpg" alt="SuperGiros" style={{ width: '60px', borderRadius: '12px', marginBottom: '12px' }} />
            <h2 style={{ margin: 0, color: '#1e3a8a', fontWeight: '800' }}>SuperGiros Login</h2>
            <p style={{ fontSize: '14px', color: '#64748b', marginTop: '6px' }}>Portal de Ventanilla Orquestado</p>
          </div>
          {loginError && <div style={{ backgroundColor: '#ffeeef', color: '#dc2626', padding: '12px', borderRadius: '8px', fontSize: '13px', marginBottom: '16px', fontWeight: '600' }}>{loginError}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
            <label style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>USUARIO</label>
            <input type="text" value={loginForm.username} onChange={(e) => setLoginForm({...loginForm, username: e.target.value})} required style={{ padding: '12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '24px' }}>
            <label style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>CONTRASEÑA</label>
            <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({...loginForm, password: e.target.value})} required style={{ padding: '12px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
          </div>
          <button type="submit" style={{ width: '100%', padding: '14px', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>Ingresar al Sistema</button>
        </form>
      </div>
    );
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght=500;600;700;800&display=swap');
        body { margin: 0; font-family: 'Plus Jakarta Sans', sans-serif; background-color: #f8fafc; color: #0f172a; }
        .app-container { display: flex; height: 100vh; width: 100vw; overflow: hidden; }
        .sidebar { width: 260px; background: linear-gradient(195deg, #1e3a8a 0%, #0f172a 100%); color: white; display: flex; flex-direction: column; padding: 32px 20px; justify-content: space-between; margin: 16px; border-radius: 24px; }
        .logo-section { display: flex; align-items: center; gap: 14px; }
        .logo-img-branding { width: 42px; height: 42px; object-fit: cover; border-radius: 12px; background-color: white; }
        .logo-section h2 { margin: 0; font-size: 24px; font-weight: 800; color: white; }
        .menu-nav { display: flex; flex-direction: column; gap: 12px; margin-top: 48px; flex-grow: 1; }
        .menu-btn { background: none; border: none; color: #94a3b8; text-align: left; padding: 12px 14px; font-size: 15px; font-weight: 600; cursor: pointer; border-radius: 14px; width: 100%; display: flex; align-items: center; gap: 14px; }
        .menu-btn.active { background-color: #2563eb; color: white; }
        .user-profile { display: flex; align-items: center; gap: 14px; background: rgba(255, 255, 255, 0.05); padding: 14px 16px; border-radius: 18px; border: 1px solid rgba(255, 255, 255, 0.1); }
        .avatar { width: 38px; height: 38px; background-color: #2563eb; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; }
        .main-content { flex-grow: 1; padding: 40px 48px; overflow-y: auto; display: flex; flex-direction: column; gap: 32px; }
        .content-header { display: flex; justify-content: space-between; align-items: center; }
        .content-header h1 { margin: 0; font-size: 32px; font-weight: 800; }
        .btn-logout { background-color: #ef4444; color: white; border: none; padding: 6px 10px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 12px; }
        .cards-layout { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; }
        .form-section { background-color: white; padding: 36px; border-radius: 24px; border-top: 5px solid #2563eb; box-shadow: 0 4px 20px rgba(0,0,0,0.01); display: flex; flex-direction: column; gap: 20px; }
        .input-group { display: flex; flex-direction: column; gap: 8px; }
        .input-group label { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; }
        .input-group input, .input-group select { padding: 14px; border: 1.5px solid #e2e8f0; border-radius: 12px; }
        .form-footer { display: flex; justify-content: space-between; align-items: center; background-color: white; padding: 32px; border-radius: 24px; }
        .btn-submit { background-color: #0f172a; color: white; border: none; padding: 16px 40px; font-size: 16px; font-weight: 700; border-radius: 12px; cursor: pointer; }
        .restricted-view { background-color: white; padding: 48px; border-radius: 24px; text-align: center; border-top: 5px solid #f59e0b; }
        .table-premium { width: 100%; border-collapse: collapse; background: white; border-radius: 16px; overflow: hidden; }
        .table-premium th { background-color: #f1f5f9; padding: 16px; text-align: left; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; }
        .table-premium td { padding: 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
        .btn-action { padding: 6px 12px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: none; margin-right: 6px; }
        .modal-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); display: flex; justify-content: center; align-items: center; z-index: 9999; }
        .modal-card { background: white; padding: 32px; border-radius: 20px; box-shadow: 0 20px 50px rgba(0,0,0,0.3); width: 100%; max-width: 440px; }
      `}</style>

      {/* 🛡️ MODAL DE CONFIRMACIÓN */}
      {modalConfig.isOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3 style={{ margin: '0 0 12px 0', color: '#0f172a' }}>{modalConfig.titulo}</h3>
            <p style={{ margin: '0 0 24px 0', color: '#475569', fontSize: '15px', lineHeight: '1.5' }}>{modalConfig.mensaje}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button type="button" className="btn-action" style={{ backgroundColor: '#e2e8f0', color: '#475569', padding: '10px 20px' }} onClick={() => setModalConfig({ ...modalConfig, isOpen: false })}>Cancelar</button>
              <button type="button" className="btn-action" style={{ backgroundColor: '#2563eb', color: 'white', padding: '10px 20px' }} onClick={modalConfig.accionConfirmar}>Confirmar Acción</button>
            </div>
          </div>
        </div>
      )}

      <div className="app-container">
        <div className="sidebar">
          <div>
            <div className="logo-section">
              <img src="/logo.jpg" alt="SuperGiros" className="logo-img-branding" />
              <h2>SuperGiros</h2>
            </div>
            <nav className="menu-nav">
              <button type="button" className={`menu-btn ${activeTab === 'emision' ? 'active' : ''}`} onClick={() => setActiveTab('emision')}>＋ Emisión de Giros</button>
              <button type="button" className={`menu-btn ${activeTab === 'historial' ? 'active' : ''}`} onClick={() => setActiveTab('historial')}>📋 Historial Administrativo</button>
            </nav>
          </div>
          <div className="user-profile">
            <div className="avatar">{userRole === 'admin' ? 'A' : 'U'}</div>
            <div style={{ flexGrow: 1 }}>
              <p style={{ margin: 0, fontWeight: '700', fontSize: '13px' }}>{userRole === 'admin' ? 'Administrador' : 'Operador Reportes'}</p>
              <span style={{ fontSize: '11px', color: '#10b981' }}>● K8s Activo</span>
            </div>
            <button type="button" onClick={handleLogout} className="btn-logout">Salir</button>
          </div>
        </div>

        <main className="main-content">
          <header className="content-header">
            <h1>Portal de Ventanilla</h1>
            <span style={{ backgroundColor: '#ecfdf5', color: '#059669', padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: '700' }}>Canales Orquestados</span>
          </header>

          {activeTab === 'emision' && (
            userRole === 'usuario' ? (
              <div className="restricted-view">
                <span style={{ fontSize: '48px' }}>📊</span>
                <h2 style={{ color: '#d97706', marginTop: '16px' }}>Acceso de Solo Reportes</h2>
                <p style={{ color: '#64748b' }}>Tu perfil no tiene permisos para emitir fondos. Navega a Historial.</p>
              </div>
            ) : (
              <form onSubmit={triggerEmitirGiroModal} className="form-giro">
                <div className="cards-layout">
                  <section className="form-section">
                    <h3>👤 Datos del Remitente</h3>
                    <div className="input-group"><label>DNI Remitente</label><input type="text" value={remitente.dni} onChange={(e) => setRemitente({...remitente, dni: e.target.value})} onBlur={handleBuscarRemitente} required /></div>
                    <div className="input-group"><label>Nombres Completos</label><input type="text" value={remitente.nombres} onChange={(e) => setRemitente({...remitente, nombres: e.target.value})} required /></div>
                    <div className="input-group"><label>Celular</label><input type="text" value={remitente.celular} onChange={(e) => setRemitente({...remitente, celular: e.target.value})} required /></div>
                  </section>
                  <section className="form-section">
                    <h3>📍 Destino del Giro</h3>
                    <div className="input-group"><label>DNI Beneficiario</label><input type="text" value={destinatario.dni} onChange={(e) => setDestinatario({...destinatario, dni: e.target.value})} required /></div>
                    <div className="input-group"><label>Nombres Beneficiario</label><input type="text" value={destinatario.nombres} onChange={(e) => setDestinatario({...destinatario, nombres: e.target.value})} required /></div>
                    <div className="input-group"><label>Sucursal</label><select value={destinatario.sucursal} onChange={(e) => setDestinatario({...destinatario, sucursal: e.target.value})}><option value="Cusco Central">Cusco Central</option><option value="Wanchaq">Wanchaq</option></select></div>
                  </section>
                </div>
                <footer className="form-footer">
                  <div className="monto-box"><label style={{ fontSize: '12px', fontWeight: '700', color: '#2563eb' }}>Importe (S/.)</label><input type="text" value={monto} onChange={(e) => setMonto(e.target.value)} required style={{ padding: '12px', fontSize: '20px', fontWeight: 'bold' }} /></div>
                  <button type="submit" disabled={procesando} className="btn-submit">{procesando ? "Procesando..." : "Emitir Giro Seguro"}</button>
                </footer>
              </form>
            )
          )}

          {activeTab === 'historial' && (
            <div style={{ background: 'white', padding: '24px', borderRadius: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0' }}>📋 Auditoría Global de Giros (SQL Server)</h3>
              <table className="table-premium">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>DNI Origen</th>
                    <th>Monto</th>
                    <th>Sede Destino</th>
                    <th>Fase de Rastreo</th>
                    <th>Control Técnico</th>
                    {userRole === 'admin' && <th>Acciones Administrativas</th>}
                  </tr>
                </thead>
                <tbody>
                  {transacciones.map((tx) => {
                    const id = tx.id !== undefined ? tx.id : tx.Id;
                    const accountid = tx.accountid !== undefined ? tx.accountid : tx.accountId;
                    const montoVal = tx.monto !== undefined ? tx.monto : tx.Monto;
                    const sede = tx.sede || tx.Sede;
                    const fase = tx.fase !== undefined ? tx.fase : tx.Fase;
                    const state = tx.state !== undefined ? tx.state : tx.State;

                    return (
                      <tr key={id} style={{ opacity: state === 0 ? 0.4 : 1, backgroundColor: state === 0 ? '#f8fafc' : 'transparent' }}>
                        <td><b>#{id}</b></td>
                        <td>{accountid}</td>
                        <td><b>S/. {montoVal ? Number(montoVal).toFixed(2) : '0.00'}</b></td>
                        <td>{sede}</td>
                        <td>{mapearTextoFase(fase)}</td>
                        <td>{state === 1 ? <span style={{ color: '#10b981' }}>● Activo</span> : <span style={{ color: '#ef4444' }}>❌ Anulado (State 0)</span>}</td>
                        
                        {userRole === 'admin' && (
                          <td>
                            {state === 1 && (
                              <>
                                {fase === 0 && <button type="button" className="btn-action" style={{ backgroundColor: '#3b82f6', color: 'white' }} onClick={() => triggerCambiarFaseModal(tx, 2, 'En camino')}>🚚 Enviar</button>}
                                {fase === 2 && <button type="button" className="btn-action" style={{ backgroundColor: '#10b981', color: 'white' }} onClick={() => triggerCambiarFaseModal(tx, 3, 'Completado')}>✅ Entregar</button>}
                                <button type="button" className="btn-action" style={{ backgroundColor: '#ef4444', color: 'white' }} onClick={() => triggerAnularModal(id)}>🚨 Anular</button>
                              </>
                            )}
                            {state === 0 && <span style={{ fontSize: '12px', color: '#94a3b8' }}>Fila Desactivada</span>}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default App;