import { Bell } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import LoadState from '../components/LoadState.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { errorMessage } from '../lib/api.js';
import { momentText, pakistanDay, today } from '../lib/format.js';

function Group({ title, notifications, onOpen }) {
  if (notifications.length === 0) return null;
  return (
    <Card title={title}>
      <ul className="status-list">
        {notifications.map(({ id, liveClass, course, startsAt, isRead }) => (
          <li key={id}>
            <span className="role-icon">
              <Bell size={20} aria-hidden="true" />
            </span>
            <div className="resource-name">
              <Link to={`/student/classes/${liveClass.id}`} className="text-link" onClick={() => !isRead && onOpen(id)}>
                Live class: {liveClass.title}
              </Link>
              <span className="muted small table-note">
                {course}, starts {momentText(startsAt)}
              </span>
            </div>
            {!isRead && <Badge tone="blue">New</Badge>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function StudentNotifications() {
  const { notifications, message, unread, load, markRead } = useNotifications();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function readAll() {
    setError('');
    setBusy(true);
    try {
      await markRead();
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(false);
    }
  }

  const isToday = ({ createdAt }) => pakistanDay(createdAt) === today();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p className="muted">You get a reminder here and by email about one hour before a live class.</p>
        </div>
        {unread > 0 && (
          <Button variant="secondary" disabled={busy} onClick={readAll}>
            Mark all as read
          </Button>
        )}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!notifications && <LoadState message={message} onRetry={load} />}
      {notifications?.length === 0 && (
        <Card title="No notifications yet">
          <p className="muted">Reminders for the live classes of your courses appear here.</p>
        </Card>
      )}
      {notifications && (
        <div className="stack">
          {/* When this fails, the notification only stays new. */}
          <Group title="Today" notifications={notifications.filter(isToday)} onOpen={(id) => markRead(id).catch(() => {})} />
          <Group
            title="Earlier"
            notifications={notifications.filter((one) => !isToday(one))}
            onOpen={(id) => markRead(id).catch(() => {})}
          />
        </div>
      )}
    </>
  );
}
