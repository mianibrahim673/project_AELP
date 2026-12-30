import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext.jsx';

// The bell of a student, with the number of new notifications.
export default function NotificationLink() {
  const { unread } = useNotifications();
  return (
    <Link
      to="/student/notifications"
      className="round-link"
      aria-label={unread > 0 ? `Notifications, ${unread} new` : 'Notifications'}
    >
      <Bell size={20} aria-hidden="true" />
      {unread > 0 && <span className="count">{unread > 9 ? '9+' : unread}</span>}
    </Link>
  );
}
