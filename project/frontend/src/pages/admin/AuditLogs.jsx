import React, { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import api from '../../api/axios';

const ROLE_COLORS = {
  admin: { bg: '#EDE9FE', color: '#5B21B6' },
  manager: { bg: '#DBEAFE', color: '#1E40AF' },
  cashier: { bg: '#D1FAE5', color: '#065F46' },
};

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/audit/?limit=100');
      setLogs(res.data || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={22} /> Activity Audit Trail (Admin Only)
          </h2>
          <p style={{ margin: '0.3rem 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Tracks POS bills, PO approvals, Store QR updates, and role changes across all modes.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={fetchLogs} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container" style={{ background: 'var(--card-bg)' }}>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Role</th>
              <th>Action</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '1.5rem' }}>Loading audit logs...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No activity logged yet.</td></tr>
            ) : (
              logs.map((log) => {
                const badge = ROLE_COLORS[log.role] || { bg: '#F3F4F6', color: '#374151' };
                return (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}>{new Date(log.created_at).toLocaleString()}</td>
                    <td style={{ fontWeight: 600 }}>{log.username}</td>
                    <td>
                      <span style={{ background: badge.bg, color: badge.color, padding: '0.15rem 0.5rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 }}>
                        {log.role}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{log.action}</td>
                    <td style={{ fontSize: '0.85rem' }}>{log.details || '-'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditLogs;
