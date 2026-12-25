import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { landingPath } from '../lib/landing.js';
import Button from './Button.jsx';

// Shows the pages inside it only to logged-in users and, if role is given, only to that role.
// This is for convenience. The server checks every request itself.
export default function ProtectedRoute({ role }) {
  const { status, user, refresh } = useAuth();
  const { pathname } = useLocation();

  if (status === 'loading') {
    return (
      <p className="page muted" role="status">
        Loading...
      </p>
    );
  }

  if (status === 'error') {
    return (
      <main className="page">
        <h1>Could not reach the server</h1>
        <p className="muted">Check your connection and try again.</p>
        <Button onClick={refresh}>Try again</Button>
      </main>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (role && !user.roles.includes(role)) return <Navigate to={landingPath(user)} replace />;

  return <Outlet />;
}
