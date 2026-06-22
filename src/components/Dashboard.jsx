import { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import Swal from 'sweetalert2';

const Dashboard = () => {
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      // Ajusta la ruta a la que te indique tu Swagger (ej: /api/transactions)
      const response = await apiClient.get('/api/Transaction'); 
      setTransactions(response.data);
    } catch (error) {
      Swal.fire('Error', 'No se pudo cargar el historial', 'error');
    }
  };

  return (
    <div className="dashboard-container">
      <h1>Historial de Transacciones</h1>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Monto</th>
            <th>Moneda</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>{t.id}</td>
              <td>{t.monto}</td>
              <td>{t.moneda}</td>
              <td>{t.state}</td>
              <td>
                <button onClick={() => console.log('Editar', t.id)}>Editar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Dashboard;