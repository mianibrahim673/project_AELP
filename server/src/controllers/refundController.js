import { REFUND_RULES } from '../config/refunds.js';
import Refund from '../models/Refund.js';
import { approveRefund, askRefund, countLessons, isFewLessons, readRefund, refuseRefund } from '../services/refund.js';
import { HttpError } from '../utils/httpError.js';
import { parseRefund } from '../validators/refund.js';
import { parseReason } from '../validators/review.js';
import { notFound, readId } from './ownCourse.js';

const DECIDED_SHOWN = 20;
const refundNotFound = () => new HttpError(404, 'Refund request not found');

// What the student sees about a request.
export const refundView = (refund) => ({
  id: refund.id,
  course: refund.course,
  courseTitle: refund.courseTitle,
  price: refund.price,
  paidAt: refund.paidAt,
  reason: refund.reason,
  details: refund.details,
  status: refund.status,
  answer: refund.answer,
  askedAt: refund.createdAt,
  decidedAt: refund.decidedAt,
});

// The student's own payment, whether it can be refunded, and the request.
export async function openRefund(req, res) {
  const course = readId(req.params.id, notFound());
  const { payment, refund, lessons, checks } = await readRefund(req.user._id, course);
  if (!payment && !refund) throw new HttpError(404, 'You have not paid for this course');
  // After a refund, the student may have bought the course again. Then the request is about the old payment.
  const isCurrent = refund && (!payment || refund.payment.equals(payment._id));
  res.json({
    payment: payment && { courseTitle: payment.courseTitle, price: payment.price, paidAt: payment.createdAt },
    refund: isCurrent ? refundView(refund) : null,
    lessons,
    checks,
    rules: REFUND_RULES,
  });
}

export async function addRefund(req, res) {
  const wanted = parseRefund(req.body);
  await askRefund(req.user._id, readId(req.params.id, notFound()), wanted);
  await openRefund(req, res);
}

// The side of the admin.

const WITH_PEOPLE = ['student', 'instructor'].map((path) => ({ path, select: 'fullName' }));

const adminView = (refund) => ({
  ...refundView(refund),
  student: refund.student?.fullName ?? 'Deleted account',
  instructor: refund.instructor?.fullName ?? 'Deleted account',
});

// The one that waits longest is first, then the last decisions.
export async function listRefunds(req, res) {
  const [waiting, decided] = await Promise.all([
    Refund.find({ status: 'pending' }).sort({ createdAt: 1, _id: 1 }).populate(WITH_PEOPLE),
    Refund.find({ status: { $ne: 'pending' } })
      .sort({ decidedAt: -1, _id: -1 })
      .limit(DECIDED_SHOWN)
      .populate(WITH_PEOPLE),
  ]);
  res.json({ waiting: waiting.map(adminView), decided: decided.map(adminView) });
}

async function findRefund(req) {
  const refund = await Refund.findById(readId(req.params.id, refundNotFound()));
  if (!refund) throw refundNotFound();
  return refund;
}

export async function openAdminRefund(req, res) {
  const refund = await findRefund(req);
  const { student, course, status, price, fee, lessonsDone, lessonsTotal } = refund;
  // The student can go on learning while the request waits.
  const now = status === 'pending' ? await countLessons(student, course) : null;
  const isOwn = student.equals(req.user._id);
  await refund.populate([...WITH_PEOPLE, { path: 'decidedBy', select: 'fullName' }]);
  res.json({
    refund: {
      ...adminView(refund),
      fromInstructor: price - fee,
      fromFee: fee,
      lessonsThen: { done: lessonsDone, total: lessonsTotal },
      lessonsNow: now && { ...now, isFew: isFewLessons(now) },
      isOwn,
      decidedBy: refund.decidedBy?.fullName ?? null,
    },
    rules: REFUND_RULES,
  });
}

// An account can be a student and an admin. Nobody decides about their own money.
async function findForDecision(req) {
  const refund = await findRefund(req);
  if (refund.student.equals(req.user._id)) {
    throw new HttpError(403, 'This is your own request, so another admin must decide');
  }
  return refund._id;
}

export async function approve(req, res) {
  await approveRefund(await findForDecision(req), req.user._id);
  res.json({ done: true });
}

export async function refuse(req, res) {
  const answer = parseReason(req.body);
  await refuseRefund(await findForDecision(req), req.user._id, answer);
  res.json({ done: true });
}
