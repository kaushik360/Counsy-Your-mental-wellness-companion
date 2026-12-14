import React, { Suspense, lazy } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getUser } from './services/storage';
import Welcome from './pages/Welcome';
import Auth from './pages/Auth';
const Home = lazy(() => import('./pages/Home'));
const Journal = lazy(() => import('./pages/Journal'));
const Counselor = lazy(() => import('./pages/Counselor'));
const Streaks = lazy(() => import('./pages/Streaks'));
const Profile = lazy(() => import('./pages/Profile'));
const EditProfile = lazy(() => import('./pages/EditProfile'));
const Insights = lazy(() => import('./pages/Insights'));
const Focus = lazy(() => import('./pages/Focus'));
const About = lazy(() => import('./pages/About'));
import ResetPassword from './pages/ResetPassword';

// The landing, login and reset pages load straight away; the rest load on first visit,
// so new visitors don't download the charts and app pages up front.

const PageSpinner: React.FC = () => (
  <div className="app-bg flex min-h-[100dvh] items-center justify-center" aria-busy="true">
    <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-teal-500 border-t-transparent" />
  </div>
);

/** Pages that need an account: wait for the session check, then send signed-out visitors to log in. */
const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (!user && !getUser()) return <Navigate to="/auth" replace />;
  return children;
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Suspense fallback={<PageSpinner />}>
          <Routes>
            <Route path="/" element={<Welcome />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/home" element={<RequireAuth><Home /></RequireAuth>} />
            <Route path="/journal" element={<RequireAuth><Journal /></RequireAuth>} />
            <Route path="/counselor" element={<RequireAuth><Counselor /></RequireAuth>} />
            <Route path="/streaks" element={<RequireAuth><Streaks /></RequireAuth>} />
            <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
            <Route path="/edit-profile" element={<RequireAuth><EditProfile /></RequireAuth>} />
            <Route path="/insights" element={<RequireAuth><Insights /></RequireAuth>} />
            <Route path="/focus" element={<RequireAuth><Focus /></RequireAuth>} />
            <Route path="/about" element={<About />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;