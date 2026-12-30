import {
  Bell,
  BookOpen,
  ClipboardList,
  GraduationCap,
  House,
  ListChecks,
  Settings,
  Video,
  Wallet,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import CourseSearch from '../components/CourseSearch.jsx';
import NotificationLink from '../components/NotificationLink.jsx';
import UserMenu from '../components/UserMenu.jsx';
import { NotificationProvider, useNotifications } from '../context/NotificationContext.jsx';
import { rolePath } from '../lib/landing.js';
import DashboardLayout from './DashboardLayout.jsx';

const NOTIFICATIONS = '/student/notifications';
const COURSES = '/student/courses';

// Sidebar pages of each role after Home. Later stories add theirs here, and a route in App.jsx.
const PAGES = {
  student: [
    { to: COURSES, label: 'Courses', Icon: BookOpen },
    { to: '/student/learning', label: 'My learning', short: 'Learning', Icon: GraduationCap },
    { to: NOTIFICATIONS, label: 'Notifications', Icon: Bell },
    { to: '/student/wallet', label: 'Wallet', Icon: Wallet },
    { to: '/student/settings', label: 'Settings', Icon: Settings },
  ],
  freelancer: [{ to: '/freelancer/settings', label: 'Settings', Icon: Settings }],
  client: [{ to: '/client/settings', label: 'Settings', Icon: Settings }],
  instructor: [
    { to: '/instructor/courses', label: 'Courses', Icon: BookOpen },
    { to: '/instructor/live-classes', label: 'Live classes', short: 'Classes', Icon: Video },
    { to: '/instructor/quizzes', label: 'Quizzes', Icon: ListChecks },
    { to: '/instructor/assignments', label: 'Assignments and projects', Icon: ClipboardList },
    { to: '/instructor/earnings', label: 'Earnings', Icon: Wallet },
    { to: '/instructor/settings', label: 'Settings', Icon: Settings },
  ],
};

// The dashboard frame of one role.
export default function RoleLayout({ role }) {
  return (
    <NotificationProvider key={role.value} isActive={role.value === 'student'}>
      <Frame role={role} />
    </NotificationProvider>
  );
}

function Frame({ role }) {
  const { unread } = useNotifications();
  const { pathname } = useLocation();
  const isStudent = role.value === 'student';
  // The list of courses has its own search.
  const hasSearch = isStudent && pathname !== COURSES;
  const pages = (PAGES[role.value] ?? []).map((page) =>
    page.to === NOTIFICATIONS ? { ...page, count: unread } : page,
  );

  return (
    <DashboardLayout
      title={role.label}
      navItems={[{ to: rolePath(role.value), label: 'Home', end: true, Icon: House }, ...pages]}
      actions={
        <>
          {hasSearch && <CourseSearch base={COURSES} />}
          {isStudent && <NotificationLink />}
          <UserMenu role={role.value} />
        </>
      }
    />
  );
}
