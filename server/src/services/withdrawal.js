import mongoose from 'mongoose';
import { WITHDRAWAL_RULES } from '../config/withdrawals.js';
import InstructorBalance from '../models/InstructorBalance.js';
import Payment from '../models/Payment.js';
import Withdrawal from '../models/Withdrawal.js';
import { HttpError } from '../utils/httpError.js';
import { EARNED } from './earnings.js';

const DUPLICATE_KEY = 11000;

// session: only inside a database transaction.
async function totalEarned(instructor, session = null) {
  const [result] = await Payment.aggregate([
    { $match: { instructor } },
    { $group: { _id: null, earned: { $sum: EARNED } } },
  ]).session(session);
  return result?.earned ?? 0;
}

// { available, pending } in whole rupees. available is below 0 when a sale was refunded after its money
// was withdrawn. Then new sales must cover it before the next withdrawal. pending: on its way, so it is not available any more.
export async function readBalances(instructor) {
  // The withdrawn money first: a sale in between then only makes the balance larger.
  const balance = await InstructorBalance.findOne({ instructor });
  const [earned, [waiting]] = await Promise.all([
    totalEarned(instructor),
    Withdrawal.aggregate([
      { $match: { instructor, completedAt: { $gt: new Date() } } },
      { $group: { _id: null, amount: { $sum: '$amount' } } },
    ]),
  ]);
  return { available: earned - (balance?.withdrawn ?? 0), pending: waiting?.amount ?? 0 };
}

// Takes money out. Both documents are saved together or not at all. Sending the same requestId
// again changes nothing.
export async function withdraw(instructor, { amount, method, lastDigits, requestId }) {
  try {
    await mongoose.connection.transaction(async (session) => {
      if (await Withdrawal.exists({ instructor, requestId }).session(session)) return;
      // First the change, then the check. A second withdrawal at the same moment cannot change the
      // same document, so MongoDB runs it again after this one, with the new number.
      const { withdrawn } = await InstructorBalance.findOneAndUpdate(
        { instructor },
        { $inc: { withdrawn: amount } },
        { returnDocument: 'after', upsert: true, session },
      );
      if (withdrawn > (await totalEarned(instructor, session))) {
        // The error also undoes the change above.
        throw new HttpError(409, 'This is more than your available balance', undefined, 'LOW_BALANCE');
      }
      const completedAt = new Date(Date.now() + WITHDRAWAL_RULES.minutes * 60_000);
      await Withdrawal.create([{ instructor, amount, method, lastDigits, requestId, completedAt }], { session });
    });
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
    // The same request twice, or the very first two withdrawals at the same moment. Only the first
    // kind is done already.
    if (await Withdrawal.exists({ instructor, requestId })) return;
    await withdraw(instructor, { amount, method, lastDigits, requestId });
  }
}
