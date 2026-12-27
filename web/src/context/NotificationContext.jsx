import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';

const EVERY_MS = 60 * 1000;
const NotificationContext = createContext(null);

// The notifications of the logged-in student, for the number in the sidebar and for the page.
// isActive: false for roles without notifications.
export function NotificationProvider({ isActive, children }) {
  // null until loaded.
  const [notifications, setNotifications] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      setNotifications((await api('/student/notifications')).notifications);
      setMessage('');
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    if (!isActive) return undefined;
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [isActive, load]);

  // id: one notification, or nothing for all of them.
  const markRead = useCallback(async (id) => {
    await api(id ? `/student/notifications/${id}/read` : '/student/notifications/read', { method: 'PUT' });
    setNotifications((current) => current.map((one) => (id && one.id !== id ? one : { ...one, isRead: true })));
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      message,
      unread: notifications?.filter(({ isRead }) => !isRead).length ?? 0,
      load,
      markRead,
    }),
    [notifications, message, load, markRead],
  );
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => useContext(NotificationContext);
