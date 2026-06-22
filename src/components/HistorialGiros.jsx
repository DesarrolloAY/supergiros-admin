// src/components/HistorialGiros.jsx
import { useState, useEffect } from 'react';
import apiClient from '../services/apiClient';

export default function HistorialGiros() {
  const [giros, setGiros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  // 🔴 NUEVO: Conexión real al backend usando tu apiClient
  useEffect(() => {
    const fetchHistorial = async () => {
      try {
        // Asegúrate de que esta línea esté en tu HistorialGiros.jsx
        const response = await apiClient.get('/api/Transaction');

        // Y esta para leer los datos (ya que ahora el controlador devuelve un objeto con { data: ... })
        const transaccionesReales = response.data.data || [];

        // Mapeamos las propiedades del backend a lo que la tabla visual espera
        const girosMapeados = transaccionesReales.map(t => {
          // Extraer la fecha del Timestamp de Google Protobuf
          let fechaFormat = 'N/A';
          if (t.fechaRealizacion) {
            fechaFormat = new Date(t.fechaRealizacion).toLocaleDateString();
          }

          return {
            id: `SG-${t.id}`,
            // Como tu proto tiene AccountId y Descripcion, los usamos para la tabla por ahora
            remitente: t.descripcion || `Cuenta ${t.accountId}`, 
            destinatario: "Cliente Final", 
            monto: t.monto,
            destino: t.sede || 'No definida',
            // Mapeamos el enum TransactionPhase (0 = Registrado/Pendiente, 1 = Pagado/Cobrado)
            estado: (t.fase === 'FASE_REGISTRADO' || t.fase === 0) ? 'Pendiente' : 'Cobrado',
            fecha: fechaFormat
          };
        });

        setGiros(girosMapeados);
      } catch (error) {
        console.error("Error obteniendo el historial:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistorial();
  }, []);

  // Lógica de filtrado en tiempo real
  const girosFiltrados = giros.filter(giro => {
    const coincideBusqueda = giro.remitente.toLowerCase().includes(busqueda.toLowerCase()) || 
                             giro.destinatario.toLowerCase().includes(busqueda.toLowerCase()) ||
                             giro.id.toLowerCase().includes(busqueda.toLowerCase());
    
    const coincideEstado = filtroEstado === 'Todos' || giro.estado === filtroEstado;
    
    return coincideBusqueda && coincideEstado;
  });

  return (
    <div className="w-full space-y-6">
      {/* Barra de Filtros Creativos */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-gray-50 p-4 rounded-2xl border border-blue-50 shadow-inner">
        {/* Input de búsqueda inteligente */}
        <div className="relative w-full md:flex-1">
          <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </span>
          <input 
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por código, remitente o destinatario..."
            className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-blue-100 bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
          />
        </div>

        {/* Botones de Filtro de Estado Estilo "Pills" */}
        <div className="flex bg-white p-1 rounded-xl border border-blue-50 shadow-sm w-full md:w-auto justify-center">
          {['Todos', 'Pendiente', 'Cobrado'].map((estado) => (
            <button
              key={estado}
              onClick={() => setFiltroEstado(estado)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                filtroEstado === estado 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'text-gray-500 hover:text-blue-600 hover:bg-gray-50'
              }`}
            >
              {estado === 'Todos' ? '🌍 Todos' : estado === 'Pendiente' ? '⏳ Pendientes' : '✅ Cobrados'}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla Responsiva con Contenedor de Scroll */}
      <div className="overflow-hidden border border-gray-100 rounded-2xl shadow-sm bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-blue-800 border-b border-gray-100">
                <th className="p-4 text-xs font-extrabold uppercase tracking-wider">Código</th>
                <th className="p-4 text-xs font-extrabold uppercase tracking-wider">Fecha</th>
                <th className="p-4 text-xs font-extrabold uppercase tracking-wider">Remitente</th>
                <th className="p-4 text-xs font-extrabold uppercase tracking-wider">Destinatario</th>
                <th className="p-4 text-xs font-extrabold uppercase tracking-wider">Destino</th>
                <th className="p-4 text-xs font-extrabold uppercase tracking-wider">Monto</th>
                <th className="p-4 text-xs font-extrabold uppercase tracking-wider text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-blue-600 font-medium animate-pulse">
                    Cargando transacciones desde el servidor...
                  </td>
                </tr>
              ) : girosFiltrados.length > 0 ? (
                girosFiltrados.map((giro) => (
                  <tr key={giro.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="p-4 font-bold text-blue-700">{giro.id}</td>
                    <td className="p-4 text-gray-500">{giro.fecha}</td>
                    <td className="p-4 font-medium text-gray-800">{giro.remitente}</td>
                    <td className="p-4 font-medium text-gray-800">{giro.destinatario}</td>
                    <td className="p-4 text-gray-600 font-medium">{giro.destino}</td>
                    <td className="p-4 font-bold text-green-600">S/. {giro.monto.toFixed(2)}</td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        giro.estado === 'Pendiente' 
                          ? 'bg-amber-50 text-amber-600 border border-amber-200' 
                          : 'bg-green-50 text-green-600 border border-green-200'
                      }`}>
                        {giro.estado}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-400 font-medium">
                    ❌ No se encontraron giros registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}