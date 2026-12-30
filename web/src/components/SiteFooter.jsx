import { Link } from 'react-router-dom';
import { PRODUCT_NAME } from '../config/brand.js';
import { useAuth } from '../context/AuthContext.jsx';
import { landingPath } from '../lib/landing.js';
import Brand from './Brand.jsx';

const SIGN_UP_LINKS = [
  { to: '/signup/student', label: 'Learn as a student' },
  { to: '/signup/instructor', label: 'Teach as an instructor' },
  { to: '/signup/freelancer', label: 'Join as a freelancer' },
  { to: '/signup/client', label: 'Join as a client' },
];

function Column({ title, links }) {
  return (
    <div>
      <h2>{title}</h2>
      <ul>
        {links.map(({ to, label }) => (
          <li key={to}>
            <Link to={to}>{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The bottom of the pages that everyone can open. It has no link to the staff login: staff know the address.
export default function SiteFooter() {
  const { user } = useAuth();
  const account = user
    ? [{ to: landingPath(user), label: 'Your dashboard' }]
    : [
        { to: '/login', label: 'Log in' },
        { to: '/signup', label: 'Sign up' },
        { to: '/forgot-password', label: 'Forgot password' },
      ];
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-about">
          <Brand />
          <p>Courses, quizzes and live classes in one place. Skill exchange and freelance jobs are coming soon.</p>
        </div>
        <Column
          title="Explore"
          links={[
            { to: '/', label: 'Home' },
            { to: '/courses', label: 'All courses' },
            { to: '/freelance', label: 'Find talent' },
          ]}
        />
        {!user && <Column title="Get started" links={SIGN_UP_LINKS} />}
        <Column title="Account" links={account} />
      </div>
      <div className="site-footer-end">
        <span>{PRODUCT_NAME} is a final-year project. Payments use demo money only.</span>
      </div>
    </footer>
  );
}
