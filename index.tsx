import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { isSupabaseConfigured } from './services/supabase';
import { captureRecoveryLink } from './pages/ResetPassword';
import './index.css';

// A password-reset email link opens the site with recovery tokens in the URL hash;
// move them aside and open the Reset Password page before the router starts.
captureRecoveryLink();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100vh', 
          padding: '20px', 
          textAlign: 'center',
          fontFamily: 'sans-serif',
          backgroundColor: '#FEF2F2',
          color: '#991B1B'
        }}>
          <h1 style={{fontSize: '24px', marginBottom: '10px', fontWeight: 'bold'}}>Something went wrong</h1>
          <p style={{marginBottom: '20px'}}>Please refresh the page or try again later.</p>
          <pre style={{
            backgroundColor: '#fff', 
            padding: '10px', 
            borderRadius: '4px', 
            overflow: 'auto', 
            maxWidth: '100%', 
            fontSize: '12px',
            textAlign: 'left'
          }}>
            {this.state.error?.message}
          </pre>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

const SetupRequired: React.FC = () => (
  <div style={{
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    minHeight: '100vh', padding: '24px', textAlign: 'center', fontFamily: 'Inter, sans-serif',
    backgroundColor: '#F8FAFC', color: '#1E293B'
  }}>
    <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '12px' }}>Counsy needs to be configured</h1>
    <p style={{ maxWidth: '480px', lineHeight: 1.6, marginBottom: '16px' }}>
      The Supabase environment variables are missing. Create a <code>.env</code> file in the project root
      (copy <code>.env.example</code>) and fill in your keys, or add them in your Vercel project settings,
      then restart the dev server / redeploy.
    </p>
    <pre style={{ backgroundColor: '#fff', border: '1px solid #E2E8F0', padding: '12px 16px', borderRadius: '8px', fontSize: '13px', textAlign: 'left', maxWidth: '100%', overflow: 'auto' }}>
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
GROQ_API_KEY=your-groq-key (optional)`}
    </pre>
  </div>
);

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      {isSupabaseConfigured ? <App /> : <SetupRequired />}
    </ErrorBoundary>
  </React.StrictMode>
);
