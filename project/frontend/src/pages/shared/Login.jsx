import React, { useState, useContext, useEffect, useCallback } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../../api/axios';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [serverStatus, setServerStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [elapsedSec, setElapsedSec] = useState(0);
  const { login } = useContext(AuthContext);

  const checkHealth = useCallback(async () => {
    setServerStatus('checking');
    setElapsedSec(0);
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    try {
      await api.get('/health', { timeout: 60000 });
      setServerStatus('online');
    } catch {
      setServerStatus('offline');
    } finally {
      clearInterval(timer);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      if (!err.response) {
        setError('Cannot reach server (Render may be waking up—wait 40s and retry).');
      } else {
        setError(err.response?.data?.detail || 'Invalid username or password');
      }
    } finally {
      setLoading(false);
    }
  };

  const statusMeta = {
    checking: {
      bg: '#FEF3C7',
      color: '#92400E',
      dot: '#F59E0B',
      text: elapsedSec >= 3
        ? `Waking up backend server (${elapsedSec}s)... Render Free takes ~30–50s`
        : 'Checking backend server...',
    },
    online: {
      bg: '#D1FAE5',
      color: '#065F46',
      dot: '#10B981',
      text: 'Backend Server Online',
    },
    offline: {
      bg: '#FEE2E2',
      color: '#991B1B',
      dot: '#EF4444',
      text: 'Backend Unreachable — check Render logs or retry',
    },
  }[serverStatus];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: '#F3F4F6', padding: '1rem' }}>
      <div style={{ background: 'white', padding: '2.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <img src="/pwa-192x192.png" alt="NexusERP Logo" style={{ width: '56px', height: '56px', borderRadius: '12px', marginBottom: '0.75rem' }} />
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1F2937', margin: 0 }}>
            <span style={{ color: '#4F46E5' }}>Nexus</span>ERP
          </h1>
          <p style={{ color: '#6B7280', marginTop: '0.35rem', marginBottom: 0 }}>Welcome back! Please sign in.</p>
        </div>

        {/* Live Backend Wake-up / Health Pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          background: statusMeta.bg,
          color: statusMeta.color,
          padding: '0.55rem 0.75rem',
          borderRadius: '0.5rem',
          marginBottom: '1rem',
          fontSize: '0.78rem',
          fontWeight: 500,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: statusMeta.dot, flexShrink: 0 }} />
            <span>{statusMeta.text}</span>
          </div>
          {serverStatus === 'offline' && (
            <button
              type="button"
              onClick={checkHealth}
              style={{ background: 'none', border: '1px solid currentColor', borderRadius: '4px', color: 'inherit', fontSize: '0.72rem', padding: '0.15rem 0.45rem', cursor: 'pointer' }}
            >
              Retry
            </button>
          )}
        </div>

        {error && <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Username</label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)} required placeholder="Enter your username" autoCapitalize="none" autoCorrect="off" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Enter your password" />
          </div>
          <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: '#6B7280' }}>
          Don't have an account? <Link to="/register" style={{ color: '#4F46E5', textDecoration: 'none', fontWeight: '500' }}>Create account</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
