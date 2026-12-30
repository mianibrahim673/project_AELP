import { BookOpen, CalendarDays, Users, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { COURSE_STATUSES } from '../config/courses.js';
import { classCourse, momentText, rupees } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';
import { useNow } from '../lib/useNow.js';
import Badge from './Badge.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';
import CourseImage from './CourseImage.jsx';
import EmptyState from './EmptyState.jsx';
import LoadState from './LoadState.jsx';
import StatCards from './StatCards.jsx';

const PATHS = ['/instructor/courses', '/instructor/live-classes', '/instructor/earnings'];
const SHOWN = 4;

export default function InstructorOverview() {
  const { data, message, retry } = useLoad(PATHS);
  const now = useNow();
  if (!data) return <LoadState message={message} onRetry={retry} />;

  const [{ courses }, { classes }, { available }] = data;
  if (courses.length === 0) {
    return (
      <EmptyState
        Icon={BookOpen}
        title="Create your first course"
        text="Add the information, lessons and a price. We check the course, and then students can find it."
      >
        <Button to="/instructor/courses/new">Create course</Button>
      </EmptyState>
    );
  }
  const coming = classes
    .filter(({ endsAt }) => Date.parse(endsAt) > now)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  return (
    <div className="stack">
      <StatCards
        items={[
          {
            to: '/instructor/courses',
            label: 'Published courses',
            value: courses.filter(({ status }) => status === 'published').length,
            Icon: BookOpen,
            tone: 'blue',
          },
          {
            to: '/instructor/courses',
            label: 'Enrollments',
            value: courses.reduce((sum, { students }) => sum + students, 0),
            Icon: Users,
            tone: 'green',
          },
          {
            to: '/instructor/live-classes',
            label: 'Upcoming classes',
            value: coming.length,
            Icon: CalendarDays,
            tone: 'ink',
          },
          {
            to: '/instructor/earnings',
            label: 'Available, demo money',
            value: rupees(available),
            Icon: Wallet,
            tone: 'gold',
          },
        ]}
      />
      <div className="work-layout">
        <Card title="Your courses">
          <ul className="status-list">
            {courses.slice(0, SHOWN).map(({ id, title, coverUrl, category, status }) => {
              const { label, tone } = COURSE_STATUSES.find(({ value }) => value === status);
              return (
                <li key={id} className="learning-row">
                  <CourseImage url={coverUrl} title={title} category={category?.name} />
                  <div className="resource-name">
                    <Link to={`/instructor/courses/${id}`} className="text-link">
                      {title}
                    </Link>
                  </div>
                  <Badge tone={tone}>{label}</Badge>
                </li>
              );
            })}
          </ul>
          <Button to="/instructor/courses/new" className="card-button">
            Create course
          </Button>
        </Card>
        <Card title="Next live classes">
          {coming.length === 0 && <p className="muted">No classes are planned.</p>}
          <ul className="status-list">
            {coming.slice(0, SHOWN).map((one) => (
              <li key={one.id}>
                <div className="resource-name">
                  <strong>{one.title}</strong>
                  <span className="muted small table-note">{classCourse(one)}</span>
                </div>
                <span className="small">{momentText(one.startsAt)}</span>
              </li>
            ))}
          </ul>
          <Button to="/instructor/live-classes" variant="secondary" className="card-button">
            {coming.length > 0 ? 'All live classes' : 'Plan a class'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
