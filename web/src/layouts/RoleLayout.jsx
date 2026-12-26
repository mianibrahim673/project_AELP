import { useState } from 'react';
import Button from '../components/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../lib/api.js';
import { rolePath } from '../lib/landing.js';
import DashboardLayout from './DashboardLayout.jsx';

// Sidebar pages of each role after Home. Later stories add theirs here, and a route in App.jsx.
const PAGES = {
  student: [
    { to: '/student/courses', label: 'Courses' },
    { to: '/student/learning', label: 'My learning' },
    { to: '/student/wallet', label: 'Wallet' },
    { to: '/student/settings', label: 'Settings' },
  ],
  freelancer: [{ to: '/freelancer/settings', label: 'Settings' }],
  client: [{ to: '/client/settings', label: 'Settings' }],
  instructor: [
    { to: '/instructor/courses', label: 'Courses' },
    { to: '/instructor/live-classes', label: 'Live classes' },
    { to: '/instructor/earnings', label: 'Earnings' },
    { to: '/instructor/settings', label: 'Settings' },
  ],
  admin: [
    { to: '/admin/reviews', label: 'Course reviews' },
    { to: '/admin/categories', label: 'Categories' },
  ],
};

// The dashboard frame of one role.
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
      navItems={[{ to: rolePath(role.value), label: 'Home', end: true }, ...(PAGES[role.value] ?? [])]}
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
