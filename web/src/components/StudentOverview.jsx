import { Bell, BookOpen, CircleCheck, GraduationCap, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext.jsx';
import { rupees } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';
import Button from './Button.jsx';
import Card from './Card.jsx';
import CourseImage from './CourseImage.jsx';
import EmptyState from './EmptyState.jsx';
import LoadState from './LoadState.jsx';
import ProgressLine from './ProgressLine.jsx';
import StatCards from './StatCards.jsx';

const PATHS = ['/student/learning', '/student/wallet'];
const SHOWN = 3;

export default function StudentOverview() {
  const { unread } = useNotifications();
  const { data, message, retry } = useLoad(PATHS);
  if (!data) return <LoadState message={message} onRetry={retry} />;

  const [{ courses }, { balance }] = data;
  // The server sends the course that was opened last first.
  const open = courses.filter(({ isComplete }) => !isComplete);
  const [current, ...others] = open.slice(0, SHOWN);

  return (
    <div className="stack">
      <StatCards
        items={[
          { to: '/student/learning', label: 'In progress', value: open.length, Icon: BookOpen, tone: 'blue' },
          {
            to: '/student/learning/completed',
            label: 'Completed',
            value: courses.length - open.length,
            Icon: CircleCheck,
            tone: 'green',
          },
          { to: '/student/wallet', label: 'Wallet, demo money', value: rupees(balance), Icon: Wallet, tone: 'gold' },
          { to: '/student/notifications', label: 'New notifications', value: unread, Icon: Bell, tone: 'ink' },
        ]}
      />
      {current ? (
        <section className="card continue-card" aria-labelledby="continue-title">
          <CourseImage url={current.coverUrl} title={current.title} />
          <div>
            <p className="muted small">Continue learning</p>
            <h2 id="continue-title">{current.title}</h2>
            <p className="muted">
              {current.next ? `Next lesson: ${current.next.title}` : 'The next lesson opens later.'}
            </p>
            <ProgressLine done={current.done.length} total={current.total} label={`Progress of ${current.title}`} />
            <Button to={`/student/learning/${current.id}`} className="card-button">
              Continue
            </Button>
          </div>
        </section>
      ) : (
        <EmptyState
          Icon={GraduationCap}
          title={courses.length > 0 ? 'You finished all your courses' : 'Start your first course'}
          text="Browse the courses and watch a free preview before you enroll."
        >
          <Button to="/student/courses">Browse courses</Button>
        </EmptyState>
      )}
      {others.length > 0 && (
        <Card title="Also in progress">
          <ul className="status-list">
            {others.map(({ id, title, instructor, coverUrl, done, total }) => (
              <li key={id} className="learning-row">
                <CourseImage url={coverUrl} title={title} />
                <div className="resource-name">
                  <Link to={`/student/learning/${id}`} className="text-link">
                    {title}
                  </Link>
                  <span className="muted small table-note">{instructor}</span>
                </div>
                <span className="muted small">
                  {done.length} of {total} lessons
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
