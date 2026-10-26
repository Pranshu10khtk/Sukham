import ApiStatusCard from './components/ApiStatusCard';

export default function App() {
  return (
    <div className="container">
      {/* Header / Brand */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'var(--forest-800)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--forest-100)',
              fontSize: '1.4rem',
              fontWeight: 800,
              boxShadow: '0 4px 12px rgba(27, 67, 50, 0.2)',
            }}
          >
            S
          </div>
          <div>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--forest-800)', letterSpacing: '-0.02em', margin: 0 }}>
              Sukham
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', margin: 0, fontWeight: 500 }}>
              Mindful Task Management &bull; MERN Foundation
            </p>
          </div>
        </div>

        <div className="badge badge-success">
          <span className="pulse-dot success" />
          MERN Development Environment Active
        </div>
      </header>

      {/* Main Content Area */}
      <main style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Welcome Hero Card */}
        <section className="card" style={{ borderLeft: '4px solid var(--forest-700)' }}>
          <span
            style={{
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              fontWeight: 700,
              color: 'var(--forest-600)',
            }}
          >
            Welcome to Sukham
          </span>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--forest-800)', marginTop: '0.25rem', marginBottom: '0.75rem' }}>
            Your Project Foundation is Ready
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>
            The architectural foundation for <strong>Sukham</strong> has been set up with React (Vite), Express.js, Node.js, and MongoDB (Mongoose).
            No business logic or task managers have been pre-built, leaving you with a clean slate to implement features step-by-step.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
              marginTop: '1.5rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border-light)',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontWeight: 600 }}>FRONTEND</div>
              <div style={{ fontWeight: 600, color: 'var(--forest-800)', marginTop: '0.2rem' }}>React 19 + Vite</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Port 5173</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontWeight: 600 }}>BACKEND API</div>
              <div style={{ fontWeight: 600, color: 'var(--forest-800)', marginTop: '0.2rem' }}>Express 4 + Node</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Port 5000</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontWeight: 600 }}>DATABASE</div>
              <div style={{ fontWeight: 600, color: 'var(--forest-800)', marginTop: '0.2rem' }}>MongoDB + Mongoose</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Port 27017 / Atlas</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', fontWeight: 600 }}>DEV PROXY</div>
              <div style={{ fontWeight: 600, color: 'var(--forest-800)', marginTop: '0.2rem' }}>Vite Proxy</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/api &rarr; :5000</div>
            </div>
          </div>
        </section>

        {/* Live Connectivity Test Card */}
        <ApiStatusCard />

        {/* Clean Scaffold Map */}
        <section className="card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--forest-800)', marginBottom: '0.75rem' }}>
            Prepared Directory Layout
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
            The following folders are prepared and ready for your step-by-step implementation:
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            <div style={{ background: 'var(--bg-cream)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <strong style={{ color: 'var(--forest-800)', fontSize: '0.9rem' }}>📂 server/</strong>
              <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: '0.5rem', fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: '1.7' }}>
                <li><code>config/db.js</code> &mdash; Mongoose connection handler</li>
                <li><code>controllers/</code> &mdash; Ready for your task controllers</li>
                <li><code>middleware/</code> &mdash; Error and validation handling</li>
                <li><code>models/</code> &mdash; Ready for Task and User Mongoose schemas</li>
                <li><code>routes/</code> &mdash; API endpoint route definitions</li>
                <li><code>utils/</code> &mdash; Server-side helpers</li>
              </ul>
            </div>

            <div style={{ background: 'var(--bg-cream)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <strong style={{ color: 'var(--forest-800)', fontSize: '0.9rem' }}>📂 client/src/</strong>
              <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: '0.5rem', fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: '1.7' }}>
                <li><code>components/</code> &mdash; Modular UI pieces (e.g. ApiStatusCard)</li>
                <li><code>layouts/</code> &mdash; Main and Dashboard layouts</li>
                <li><code>pages/</code> &mdash; Route views (e.g. Tasks, Settings)</li>
                <li><code>services/</code> &mdash; Frontend API service handlers</li>
                <li><code>hooks/</code> &mdash; Custom React hooks</li>
                <li><code>context/</code> &mdash; Task and auth state management</li>
                <li><code>utils/</code> &mdash; Formatting &amp; helper functions</li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer style={{ marginTop: '3rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.825rem', color: 'var(--text-light)' }}>
        <div>Sukham &mdash; Mindful Task Manager Setup</div>
        <div>Ready for feature implementation</div>
      </footer>
    </div>
  );
}
