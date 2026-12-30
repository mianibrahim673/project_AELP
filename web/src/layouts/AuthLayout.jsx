import { ArrowRightLeft, Briefcase, GraduationCap, ShieldCheck } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Brand from '../components/Brand.jsx';

const POINTS = [
  { title: 'Learn', text: 'Video lessons, quizzes and live classes', Icon: GraduationCap },
  { title: 'Exchange', text: 'Teach one skill and learn another', Icon: ArrowRightLeft, isSoon: true },
  { title: 'Work', text: 'Freelance projects for your skills', Icon: Briefcase, isSoon: true },
];

// isStaff: the pages of staff, without the text for new users.
export default function AuthLayout({ isStaff = false }) {
  return (
    <div className="auth">
      <aside className="auth-panel">
        <Brand />
        <div className="auth-message">
          <h2>{isStaff ? 'Staff area' : 'Learn a skill. Put it to work.'}</h2>
          {isStaff ? (
            <p>Learners, clients, freelancers and instructors log in on the normal page.</p>
          ) : (
            <ul>
              {POINTS.map(({ title, text, Icon, isSoon }) => (
                <li key={title}>
                  <Icon size={22} aria-hidden="true" />
                  <div>
                    <strong>
                      {title} {isSoon && <Badge tone="gold">Coming soon</Badge>}
                    </strong>
                    <span>{text}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="auth-note">
          <ShieldCheck size={18} aria-hidden="true" />
          {isStaff ? 'Every login needs a code from your email.' : 'We confirm every account with a code by email.'}
        </p>
      </aside>
      <main className="auth-main">
        <div className="auth-form">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
