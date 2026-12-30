import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Button from '../components/Button.jsx';
import LoadState from '../components/LoadState.jsx';
import { STAFF_AREAS, areaPath, staffRoleName } from '../config/staff.js';
import { useStaff } from '../context/StaffContext.jsx';
import { errorMessage } from '../lib/api.js';
import DashboardLayout from './DashboardLayout.jsx';

// The frame of the staff pages. The sidebar shows only what the role can open.
export default function StaffLayout() {
  const { status, staff, refresh, logout } = useStaff();
  const { pathname } = useLocation();
  const [message, setMessage] = useState('');

  if (status !== 'ready') {
    return (
      <main className="page">
        <LoadState message={status === 'error' ? 'Could not reach the server.' : ''} onRetry={refresh} />
      </main>
    );
  }
  if (!staff) return <Navigate to="/staff/login" replace state={{ from: pathname }} />;

  const area = pathname.split('/')[2];
  if (area && !staff.areas.includes(area)) return <Navigate to="/admin" replace />;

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
      title={staffRoleName(staff.role)}
      navItems={[
        { to: '/admin', label: 'Home', end: true },
        ...STAFF_AREAS.filter(({ value }) => staff.areas.includes(value)).map(({ value, label }) => ({
          to: areaPath(value),
          label,
        })),
      ]}
      actions={
        <>
          {message && (
            <span className="form-error" role="alert">
              {message}
            </span>
          )}
          <Button variant="secondary" onClick={handleLogout}>
            Log out
          </Button>
        </>
      }
    />
  );
}
