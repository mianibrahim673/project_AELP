import { House } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import AccountMenu from '../components/AccountMenu.jsx';
import LoadState from '../components/LoadState.jsx';
import { STAFF_AREAS, areaPath, staffRoleName } from '../config/staff.js';
import { useStaff } from '../context/StaffContext.jsx';
import DashboardLayout from './DashboardLayout.jsx';

// The frame of the staff pages. The sidebar shows only what the role can open.
export default function StaffLayout() {
  const { status, staff, refresh, logout } = useStaff();
  const { pathname } = useLocation();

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

  return (
    <DashboardLayout
      title={staffRoleName(staff.role)}
      navItems={[
        { to: '/admin', label: 'Home', end: true, Icon: House },
        ...STAFF_AREAS.filter(({ value }) => staff.areas.includes(value)).map(({ value, label, short, Icon }) => ({
          to: areaPath(value),
          label,
          short,
          Icon,
        })),
      ]}
      actions={<AccountMenu person={staff} onLogout={logout} />}
    />
  );
}
