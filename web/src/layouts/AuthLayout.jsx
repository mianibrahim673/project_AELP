import { ArrowRightLeft, Briefcase, GraduationCap } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { PRODUCT_NAME } from '../config/brand.js';

const BLOCKS = [
  { tone: 'blue', title: 'Learn', text: 'Courses, live classes and certificates', Icon: GraduationCap },
  { tone: 'gold', title: 'Exchange', text: 'Teach one skill, learn another, no money involved', Icon: ArrowRightLeft },
  { tone: 'green', title: 'Earn', text: 'Projects, milestones and protected payments', Icon: Briefcase },
];

// isStaff: the pages of staff, without the text for new users.
export default function AuthLayout({ isStaff = false }) {
  return (
    <div className="auth">
      <aside className="auth-panel">
        <Link to="/" className="brand">
          {PRODUCT_NAME}
        </Link>
        {!isStaff && (
          <ul className="auth-blocks">
            {BLOCKS.map(({ tone, title, text, Icon }) => (
              <li key={title} className={`auth-block auth-block-${tone}`}>
                <Icon size={28} aria-hidden="true" />
                <div>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p>
          {isStaff
            ? 'Staff area. Learners, clients, freelancers and instructors log in on the normal page.'
            : 'One account for every role. Switch whenever you need to.'}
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
