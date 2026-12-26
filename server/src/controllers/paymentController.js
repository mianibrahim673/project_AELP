import Payment from '../models/Payment.js';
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

export async function openReceipt(req, res) {
  const course = readId(req.params.id, noReceipt());
  const payment = await Payment.findOne({ student: req.user._id, course }).populate('instructor', 'fullName');
  if (!payment) throw noReceipt();
  const { id, createdAt, courseTitle, price, instructor } = payment;
  res.json({
    receipt: {
      id,
      paidAt: createdAt,
      paidBy: req.user.fullName,
      paidTo: instructor?.fullName ?? 'Deleted account',
      courseTitle,
      price,
    },
  });
}
