import { useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';

function LoadingScreen() {
  return <div className="auth-loading" role="status"><span className="loading-spinner" />Checking your session…</div>;
}

export function ProtectedRoute({ roles }) {
  const { user, role, roleError, loading, configured, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [signOutError, setSignOutError] = useState('');

  async function handleSignOut() {
    setSignOutError('');
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (error) {
      setSignOutError(error.message);
    }
  }

  if (loading) return <LoadingScreen />;
  if (!configured) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!role) {
    return (
      <div className="auth-config-error">
        <h1>{roleError ? "We couldn't confirm your account role" : 'Your account role is not set up yet'}</h1>
        <p>{roleError || 'Please contact your MindMetrics administrator to finish setting up your account.'}</p>
        <button className="button" type="button" onClick={handleSignOut}>Sign out and return to sign in</button>
        {signOutError && <p className="form-error" role="alert">{signOutError}</p>}
      </div>
    );
  }
  if (roles && !roles.includes(role)) return <Navigate to="/app" replace />;
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, role, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return user && role ? <Navigate to="/app" replace /> : <Outlet />;
}
