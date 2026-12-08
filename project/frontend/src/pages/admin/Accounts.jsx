import React, { useState, useEffect } from 'react';
import api from '../../api/axios';

const Accounts = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/auth/users');
      setUsers(res.data || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setError(null);
    setMessage('');
    try {
      await api.patch(`/auth/users/${userId}/role`, { role: newRole });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      setMessage('User role updated.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to update user role.');
    }
  };

  if (loading) return <div style={{ padding: '2rem' }}>Loading accounts...</div>;

  return (
    <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <h2 style={{ margin: 0 }}>User Accounts & Role Management (Admin Only)</h2>
        <p style={{ color: 'var(--text-muted)', margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
          Manage access modes: Admin (QR & Users), Manager (Stock & Restock Approvals), Cashier (POS Billing).
        </p>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container" style={{ background: 'var(--card-bg)' }}>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Email</th>
              <th>Role / Mode</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>#{user.id}</td>
                <td style={{ fontWeight: 600 }}>{user.username}</td>
                <td>{user.email}</td>
                <td>
                  <select
                    value={user.role || 'cashier'}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    disabled={user.username === 'admin'}
                    style={{ maxWidth: '160px', padding: '0.3rem 0.5rem' }}
                  >
                    <option value="admin">admin</option>
                    <option value="manager">manager</option>
                    <option value="cashier">cashier</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Accounts;
