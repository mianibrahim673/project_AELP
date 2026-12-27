import Notification from '../models/Notification.js';
import { HttpError } from '../utils/httpError.js';
import { readId } from './ownCourse.js';

const SHOWN = 50;
const notFound = () => new HttpError(404, 'Notification not found');

export async function listNotifications(req, res) {
  const found = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(SHOWN)
    .populate({ path: 'liveClass', populate: { path: 'course', select: 'title' } });
  const notifications = found
    // Not the ones of a class that was cancelled or moved.
    .filter(({ liveClass, startsAt }) => liveClass?.startsAt.getTime() === startsAt.getTime())
    .map(({ id, liveClass, startsAt, readAt, createdAt }) => ({
      id,
      liveClass: { id: liveClass.id, title: liveClass.title },
      course: liveClass.course?.title ?? 'Deleted course',
      startsAt,
      isRead: Boolean(readAt),
      createdAt,
    }));
  res.json({ notifications, unread: notifications.filter(({ isRead }) => !isRead).length });
}

export async function readNotification(req, res) {
  const own = { _id: readId(req.params.id, notFound()), user: req.user._id };
  if (!(await Notification.exists(own))) throw notFound();
  await Notification.updateOne({ ...own, readAt: null }, { readAt: new Date() });
  res.json({ read: true });
}

export async function readAllNotifications(req, res) {
  await Notification.updateMany({ user: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ read: true });
}
