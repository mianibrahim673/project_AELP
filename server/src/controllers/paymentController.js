import Payment from '../models/Payment.js';
import Refund from '../models/Refund.js';
import { buyCourse } from '../services/purchase.js';
import { HttpError } from '../utils/httpError.js';
import { notFound, readId } from './ownCourse.js';

const noReceipt = () => new HttpError(404, 'Receipt not found');

// The answer says whether there is a receipt: an enrolled student who got the course for free has none.
export async function buy(req, res) {
  const course = readId(req.params.id, notFound());
  const user = req.user._id;
  await buyCourse({ user, course, seenPrice: req.body?.price, notFound });
  res.json({ paid: Boolean(await Payment.exists({ student: user, course })) });
}

// After a refund, the payment is gone but its copy is in the request. So the receipt stays.
export async function openReceipt(req, res) {
  const course = readId(req.params.id, noReceipt());
  const own = { student: req.user._id, course };
  const payment = await Payment.findOne(own).populate('instructor', 'fullName');
  const refund = payment ? null : await Refund.findOne({ ...own, status: 'approved' }).populate('instructor', 'fullName');
  if (!payment && !refund) throw noReceipt();
  const { courseTitle, price, instructor } = payment ?? refund;
  res.json({
    receipt: {
      id: payment?.id ?? refund.payment.toString(),
      paidAt: payment?.createdAt ?? refund.paidAt,
      refundedAt: refund?.decidedAt ?? null,
      paidBy: req.user.fullName,
      paidTo: instructor?.fullName ?? 'Deleted account',
      courseTitle,
      price,
    },
  });
}
