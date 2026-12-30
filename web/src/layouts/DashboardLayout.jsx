import { NavLink, Outlet } from 'react-router-dom';
import BottomNav from '../components/BottomNav.jsx';
import Brand from '../components/Brand.jsx';

// Use as a parent route. navItems: [{ to, label, short, end, Icon, count }]: at the side, and on a phone at
// the bottom, where the first four stay in view. short: a shorter label for the phone.
// actions appear on the right of the top bar.
export default function DashboardLayout({ title, navItems = [], actions }) {
  return (
    <div className="dashboard">
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Dashboard">
          {navItems.map(({ to, label, end, Icon, count }) => (
            <NavLink key={to} to={to} end={end} className="nav-link">
              <Icon size={19} aria-hidden="true" />
              {count > 0 ? `${label} (${count})` : label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="dashboard-main">
        <header className="topbar">
          <span className="topbar-brand">
            <Brand />
          </span>
          <strong className="topbar-title">{title}</strong>
          <div className="header-end">{actions}</div>
        </header>
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
      <BottomNav label="Phone menu" items={navItems} />
    </div>
  );
}
