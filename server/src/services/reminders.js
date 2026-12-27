import { isDatabaseConnected } from '../config/db.js';
import { REMINDER_RULES } from '../config/liveClasses.js';
import Enrollment from '../models/Enrollment.js';
import LiveClass from '../models/LiveClass.js';
import Notification from '../models/Notification.js';
import ReminderCount from '../models/ReminderCount.js';
import { today } from '../utils/day.js';
import { audienceOf } from './classAudience.js';
import { mailer } from './mailer.js';

const DUPLICATE_KEY = 11000;

// Writes the missing reminders for all classes that start soon.
async function addReminders(now) {
  const until = new Date(now.getTime() + REMINDER_RULES.beforeMinutes * 60_000);
  const classes = await LiveClass.find({ startsAt: { $gt: now, $lte: until } });
  for (const { _id: liveClass, course, group, startsAt } of classes) {
    const [students, reminded] = await Promise.all([
      Enrollment.distinct('user', audienceOf({ course, group })),
      Notification.distinct('user', { liveClass, startsAt }),
    ]);
    const known = new Set(reminded.map(String));
    const missing = students.filter((user) => !known.has(user.toString()));
    if (missing.length === 0) continue;
    try {
      await Notification.insertMany(
        missing.map((user) => ({ user, liveClass, startsAt })),
        { ordered: false },
      );
    } catch (error) {
      // Another server wrote some of them at the same moment. The others are saved.
      if (error.code !== DUPLICATE_KEY) throw error;
    }
  }
}

// Counts one more email of today, or returns false when the limit is reached.
async function countEmail(now) {
  const open = { _id: today(now), emails: { $lt: REMINDER_RULES.maxEmailsPerDay } };
  const oneMore = { $inc: { emails: 1 } };
  try {
    await ReminderCount.updateOne(open, oneMore, { upsert: true });
    return true;
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
    // The day exists. It is full, or another server added it at this moment. Then there is still room.
    const { matchedCount } = await ReminderCount.updateOne(open, oneMore);
    return matchedCount === 1;
  }
}

// Sends the emails that no server has taken yet. A failed one is not sent again, because the provider
// may have sent it anyway. The reminder on the website is there in every case.
async function sendEmails(now) {
  const open = { emailTakenAt: null, startsAt: { $gt: now } };
  for (;;) {
    const reminder = await Notification.findOneAndUpdate(open, { emailTakenAt: new Date() }).populate(['user', 'liveClass']);
    if (!reminder) return;
    const { user, liveClass, startsAt } = reminder;
    // The class may have been moved or cancelled a moment ago.
    const isCurrent = liveClass?.startsAt.getTime() === startsAt.getTime();
    if (!isCurrent || !user?.emailVerified) continue;
    if (!(await Enrollment.exists({ ...audienceOf(liveClass), user: user._id }))) continue;
    if (!(await countEmail(now))) {
      console.error('Reminder email not sent: the limit of today is reached');
      continue;
    }
    // The mailer has already written the reason in the log.
    await mailer.sendClassReminder(user.email, liveClass).catch(() => {});
  }
}

export async function remind(now = new Date()) {
  // The index must be there before the first reminder.
  await Notification.init();
  await addReminders(now);
  // Without the settings of the provider, the emails stay open for a server that has them.
  if (mailer.isSetUp()) await sendEmails(now);
}

// Looks for classes again and again while the server runs.
export function startReminders() {
  let isBusy = false;
  const timer = setInterval(async () => {
    if (isBusy || !isDatabaseConnected()) return;
    isBusy = true;
    try {
      await remind();
    } catch (error) {
      console.error('Reminders failed:', error.message);
    } finally {
      isBusy = false;
    }
  }, REMINDER_RULES.everySeconds * 1000);
  return () => clearInterval(timer);
}
