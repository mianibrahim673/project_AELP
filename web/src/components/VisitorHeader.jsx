import { BookOpen, Briefcase, House, LayoutDashboard, LogIn, Search } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { NotificationProvider } from '../context/NotificationContext.jsx';
import { landingPath } from '../lib/landing.js';
import BottomNav from './BottomNav.jsx';
import Button from './Button.jsx';
import CourseSearch from './CourseSearch.jsx';
import NotificationLink from './NotificationLink.jsx';
import PublicHeader from './PublicHeader.jsx';
import UserMenu from './UserMenu.jsx';

// The header of the pages that everyone can open. On a phone its links are at the bottom of the screen.
export default function VisitorHeader() {
  const { user } = useAuth();
  // The list of courses has its own search.
  const hasSearch = useLocation().pathname !== '/courses';
  const isStudent = Boolean(user?.roles.includes('student'));
  const last = user
    ? { to: landingPath(user), label: 'Dashboard', Icon: LayoutDashboard }
    : { to: '/login', label: 'Log in', Icon: LogIn };
  return (
    <>
      <PublicHeader>
        <nav className="site-menu" aria-label="Main">
          <NavLink to="/courses">Explore courses</NavLink>
          <NavLink to="/freelance">Find talent</NavLink>
        </nav>
        <div className="header-end">
          {hasSearch && (
            <>
              <CourseSearch />
              <Link to="/courses" className="round-link search-link" aria-label="Search courses">
                <Search size={20} aria-hidden="true" />
              </Link>
            </>
          )}
          {user ? (
            <>
              {isStudent && (
                <NotificationProvider isActive>
                  <NotificationLink />
                </NotificationProvider>
              )}
              <UserMenu />
            </>
          ) : (
            <>
              <Button to="/login" variant="text" className="header-login">
                Log in
              </Button>
              <Button to="/signup">Sign up</Button>
            </>
          )}
        </div>
      </PublicHeader>
      <BottomNav
        label="Phone menu"
        items={[
          { to: '/', label: 'Home', end: true, Icon: House },
          { to: '/courses', label: 'Courses', Icon: BookOpen },
          { to: '/freelance', label: 'Freelance', Icon: Briefcase },
          last,
        ]}
      />
    </>
  );
}
