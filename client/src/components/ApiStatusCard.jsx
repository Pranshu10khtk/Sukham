import { useState, useEffect } from 'react';
import { getHealthStatus } from '../services/api';

/**
 * Reusable ApiStatusCard Component
 * Verifies and demonstrates frontend-to-backend connectivity via Vite's /api proxy
 */
export default function ApiStatusCard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [lastChecked, setLastChecked] = useState(null);

  const fetchStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getHealthStatus();
      setData(result);
    } catch (err) {
      setError(err.message || 'Unable to connect to the backend server');
      setData(null);
    } finally {
      setLoading(false);
      setLastChecked(new Date().toLocaleTimeString());
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  return (
    <div className="card" style={{ marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--forest-800)', margin: 0 }}>
            Backend & Database Connectivity
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Testing communication via Vite proxy (<code style={{ background: 'var(--forest-50)', padding: '2px 6px', borderRadius: '4px', color: 'var(--forest-700)' }}>/api/health</code> &rarr; port 5000)
          </p>
        </div>

        <button
          onClick={fetchStatus}
          disabled={loading}
          className="btn-outline"
          style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
          id="recheck-health-btn"
        >
          {loading ? 'Checking...' : 'Re-check Connection'}
        </button>
      </div>

      {loading && !data && !error && (
        <div style={{ padding: '1rem', background: 'var(--bg-cream)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="pulse-dot pending" />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Probing Express server health endpoint...</span>
        </div>
      )}

      {error && (
        <div style={{ padding: '1.25rem', background: 'var(--status-error-bg)', borderRadius: 'var(--radius-md)', border: '1px solid #F5C7BE' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span className="pulse-dot error" />
            <strong style={{ color: 'var(--status-error-text)', fontSize: '0.95rem' }}>Connection Failed</strong>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--status-error-text)', margin: 0 }}>
            {error}
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
            Ensure your backend server is running in a separate terminal via <code>cd server &amp;&amp; npm run dev</code>.
          </p>
        </div>
      )}

      {data && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            {/* Express Server Badge */}
            <div style={{ background: 'var(--forest-50)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-accent)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--forest-700)', letterSpacing: '0.05em' }}>
                Express Server
              </div>
              <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="pulse-dot success" />
                <span style={{ fontWeight: 700, color: 'var(--forest-800)', fontSize: '1rem' }}>
                  {data.status === 'ok' ? 'Online' : data.status}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                Uptime: {data.uptime || 'N/A'}
              </div>
            </div>

            {/* MongoDB Badge */}
            <div style={{ background: 'var(--forest-50)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-accent)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--forest-700)', letterSpacing: '0.05em' }}>
                MongoDB Database
              </div>
              <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className={`pulse-dot ${data.database?.connected ? 'success' : 'pending'}`} />
                <span style={{ fontWeight: 700, color: data.database?.connected ? 'var(--forest-800)' : '#8A6517', fontSize: '1rem' }}>
                  {data.database?.connected ? 'Connected' : (data.database?.status || 'Disconnected')}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                {data.database?.connected ? 'Mongoose ready' : 'Check server/.env connection URI'}
              </div>
            </div>
          </div>

          <details style={{ background: 'var(--bg-cream)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', fontSize: '0.8rem' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--forest-700)' }}>
              View raw /api/health JSON payload
            </summary>
            <pre style={{ marginTop: '0.75rem', overflowX: 'auto', background: '#FFFFFF', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', color: 'var(--text-main)' }}>
              {JSON.stringify(data, null, 2)}
            </pre>
          </details>

          {lastChecked && (
            <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-light)', textAlign: 'right' }}>
              Last checked: {lastChecked}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
