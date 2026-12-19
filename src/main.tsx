import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorState> {
  state: ErrorState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorState {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#0E0B0E',
            color: '#F4F4F5',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <h1 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            Something went wrong loading saved settings
          </h1>
          <p style={{ fontSize: '13px', color: '#A1A1AA', marginBottom: '16px', maxWidth: '420px' }}>
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              try {
                window.localStorage.removeItem('flarial_be_profiles_v1');
                window.localStorage.removeItem('flarial_be_active_profile_v1');
              } catch {
                // ignore
              }
              window.location.reload();
            }}
            style={{
              background: '#FF2E4C',
              color: '#fff',
              border: 0,
              borderRadius: '10px',
              padding: '10px 18px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Reset &amp; Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Clear any stale dev service worker caches from earlier builds
if ('serviceWorker' in navigator && window.location.hostname.includes('ais-dev-')) {
  void navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((reg) => {
      void reg.unregister();
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
