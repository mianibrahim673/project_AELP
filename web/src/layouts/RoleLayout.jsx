import { useState } from 'react';
import Button from '../components/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../lib/api.js';
import { rolePath } from '../lib/landing.js';
import DashboardLayout from './DashboardLayout.jsx';

// The dashboard frame of one role. Later stories add their pages to navItems.
export default function RoleLayout({ role }) {
  const { user, logout } = useAuth();
  const [message, setMessage] = useState('');

  async function handleLogout() {
    setMessage('');
    try {
      await logout();
    } catch (error) {
      setMessage(`You are still logged in. ${errorMessage(error)}`);
    }
  }

  return (
    <DashboardLayout
      title={role.label}
      navItems={[{ to: rolePath(role.value), label: 'Home', end: true }]}
      actions={
        <>
          {message && (
            <span className="form-error" role="alert">
              {message}
            </span>
          )}
          {user.roles.length > 1 && (
            <Button variant="text" to="/login/role">
              Switch role
            </Button>
          )}
          <Button variant="secondary" onClick={handleLogout}>
            Log out
          </Button>
        </>
      }
    />
  );
}
