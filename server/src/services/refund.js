import { REFUND_RULES } from '../config/refunds.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import LiveClass from '../models/LiveClass.js';
import Notification from '../models/Notification.js';
import Payment from '../models/Payment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Refund from '../models/Refund.js';
import Transaction from '../models/Transaction.js';
import Wallet from '../models/Wallet.js';
import { HttpError } from '../utils/httpError.js';
import { logged } from './activity.js';
import { progressOf } from './progress.js';

const DUPLICATE_KEY = 11000;
const DAY = 24 * 60 * 60 * 1000;

const decidedAlready = () => new HttpError(409, 'This request was decided a moment ago. Please reload the page.');

// How many lessons of the course the student has done now: { done, total }.
export async function countLessons(user, course) {
  const [enrollment, found] = await Promise.all([Enrollment.findOne({ user, course }), Course.findById(course)]);
  if (!enrollment || !found) return { done: 0, total: 0 };
  const { done, total } = progressOf(enrollment, found);
  return { done: done.length, total };
}

export const isFewLessons = ({ done, total }) => total === 0 || done * 100 < REFUND_RULES.belowPercent * total;

// The payment of a student for a course, the request for its refund, and which rules are kept.
// payment is null when there is nothing to pay back. refund is null when nobody has asked.
export async function readRefund(student, course) {
  const [payment, refund, lessons] = await Promise.all([
    Payment.findOne({ student, course }),
    Refund.findOne({ student, course }),
    countLessons(student, course),
  ]);
  const isInTime = Boolean(payment) && Date.now() < payment.createdAt.getTime() + REFUND_RULES.withinDays * DAY;
  return { payment, refund, lessons, checks: { isInTime, isFewLessons: isFewLessons(lessons), isFirst: !refund } };
}

// Saves the request. Asking again changes nothing.
export async function askRefund(student, course, wanted) {
  const { payment, refund, lessons, checks } = await readRefund(student, course);
  if (!payment) throw new HttpError(404, 'Payment not found');
  if (refund?.payment.equals(payment._id)) return;
  if (!Object.values(checks).every(Boolean)) {
    throw new HttpError(409, 'This payment does not fit the refund rules');
  }
  const { instructor, courseTitle, price, fee, createdAt: paidAt } = payment;
  try {
    await Refund.create({
      ...wanted,
      ...{ student, instructor, course, payment: payment._id, courseTitle, price, fee, paidAt },
      lessonsDone: lessons.done,
      lessonsTotal: lessons.total,
    });
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
  }
}

// The first decision wins. The status is part of the search, so there is never a second one.
const decide = (id, staff, changes, session) =>
  Refund.findOneAndUpdate(
    { _id: id, status: 'pending' },
    { ...changes, decidedBy: staff._id, decidedByName: staff.fullName, decidedAt: new Date() },
    { session, returnDocument: 'after', runValidators: true },
  );

const logEntry = ({ courseTitle, price }) => ({ target: courseTitle, details: `Rs ${price.toLocaleString('en-US')}` });

export const refuseRefund = (id, staff, answer) =>
  logged(staff, 'Refused a refund', async (session) => {
    const refund = await decide(id, staff, { status: 'refused', answer }, session);
    if (!refund) throw decidedAlready();
    return logEntry(refund);
  });

// Everything below happens together or not at all: the student gets the price, the instructor and the
// platform lose their parts, and the course closes.
async function payBack(session, id, staff) {
  const refund = await decide(id, staff, { status: 'approved' }, session);
  if (!refund) throw decidedAlready();
  const { student: user, course, courseTitle, price } = refund;
  const { deletedCount } = await Payment.deleteOne({ _id: refund.payment }, { session });
  if (deletedCount === 0) throw new HttpError(409, 'The payment of this request was not found');
  // Without the limit of the wallet, because this is the student's own money.
  await Wallet.updateOne({ user }, { $inc: { balance: price } }, { session, upsert: true });
  await Transaction.create(
    [{ user, type: 'refund', title: courseTitle, amount: price, course, requestId: `refund-${refund.id}` }],
    { session },
  );
  await Enrollment.deleteOne({ user, course }, { session });
  await QuizAttempt.deleteMany({ student: user, course }, { session });
  const classes = await LiveClass.distinct('_id', { course }).session(session);
  await Notification.deleteMany({ user, liveClass: { $in: classes } }, { session });
  return logEntry(refund);
}

export const approveRefund = (id, staff) =>
  logged(staff, 'Approved a refund', (session) => payBack(session, id, staff));
