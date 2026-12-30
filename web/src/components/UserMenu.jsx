import { ArrowRightLeft, LayoutDashboard, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { landingPath, rolePath } from '../lib/landing.js';
import AccountMenu from './AccountMenu.jsx';

// The account menu of everyone who is not staff. role: the open dashboard, or nothing on a public page.
export default function UserMenu({ role }) {
  const { user, logout } = useAuth();
  const hasMany = user.roles.length > 1;
  const settingsRole = role ?? (hasMany ? null : user.roles[0]);
  const links = [
    { to: role ? rolePath(role) : landingPath(user), label: 'Dashboard', Icon: LayoutDashboard },
    settingsRole && { to: `${rolePath(settingsRole)}/settings`, label: 'Settings', Icon: Settings },
    // Without a remembered role, "Dashboard" already opens the page to choose one.
    hasMany && { to: '/login/role', label: 'Switch role', Icon: ArrowRightLeft },
  ].filter(Boolean);
  const isRepeated = links[0].to === '/login/role';
  return <AccountMenu person={user} links={isRepeated ? links.slice(1) : links} onLogout={logout} />;
}
