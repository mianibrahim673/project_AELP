import mongoose from 'mongoose';
import { PRICE_RULES } from '../config/courses.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Payment from '../models/Payment.js';
import Transaction from '../models/Transaction.js';
import Wallet from '../models/Wallet.js';
import WishlistItem from '../models/WishlistItem.js';
import { HttpError } from '../utils/httpError.js';
import { visibleCourses } from './courseVisibility.js';

const DUPLICATE_KEY = 11000;

// The website shows the same number to the instructor, in CoursePrice.jsx.
const feeOf = (price) => Math.round((price * PRICE_RULES.feePercent) / 100);

// Everything below happens together or not at all, so nobody can pay without getting the course.
async function pay(session, { user, course: id, seenPrice, notFound }) {
  if (await Enrollment.exists({ user, course: id }).session(session)) return;
  const course = await Course.findOne({ ...visibleCourses(), _id: id })
    .select('title price instructor')
    .session(session);
  if (!course) throw notFound();
  const { price, title, instructor } = course;
  if (instructor.equals(user)) throw new HttpError(409, 'This is your own course');
  // Nobody pays a price that they have not seen.
  if (price !== seenPrice) {
    throw new HttpError(409, 'The price has changed. Check the new price first.', undefined, 'PRICE_CHANGED');
  }
  if (price === 0) throw new HttpError(409, 'This course is free');

  // The balance is part of the search, so it can never go below 0.
  const { modifiedCount } = await Wallet.updateOne(
    { user, balance: { $gte: price } },
    { $inc: { balance: -price } },
    { session },
  );
  if (modifiedCount === 0) {
    throw new HttpError(409, 'Your wallet does not have enough money', undefined, 'LOW_BALANCE');
  }
  await Enrollment.create([{ user, course: id }], { session });
  await Payment.create([{ student: user, instructor, course: id, courseTitle: title, price, fee: feeOf(price) }], {
    session,
  });
  await Transaction.create(
    // A course is paid once, so its id is enough to tell the same request again.
    [{ user, type: 'course', title, amount: -price, course: id, requestId: `course-${id}` }],
    { session },
  );
  await WishlistItem.deleteOne({ user, course: id }, { session });
}

// Pays for a course from the demo wallet and enrolls the student. A second request, also at the same
// moment, changes nothing. seenPrice: the price that the student agreed to.
export async function buyCourse(wanted) {
  try {
    await mongoose.connection.transaction((session) => pay(session, wanted));
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
  }
}
