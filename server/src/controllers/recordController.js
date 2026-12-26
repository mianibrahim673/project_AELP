import Payment from '../models/Payment.js';
import Withdrawal from '../models/Withdrawal.js';
import { EARNED } from '../services/earnings.js';
import { createdBetween } from '../utils/day.js';
import { parseHistory } from '../validators/wallet.js';
import { withdrawalStatus } from './withdrawalController.js';

const PAGE_SIZE = 20;
// sale: a student has bought a course. The website has the same types in config/wallet.js.
const TYPES = ['sale', 'withdrawal'];

// The two kinds of records become lines of the same form, so the database can sort them together.
const saleLines = (wanted) => [
  { $match: wanted },
  { $project: { type: 'sale', title: '$courseTitle', price: 1, fee: 1, amount: EARNED, createdAt: 1 } },
];
const withdrawalLines = (wanted) => [
  { $match: wanted },
  {
    $project: {
      type: 'withdrawal',
      method: 1,
      lastDigits: 1,
      amount: { $multiply: ['$amount', -1] },
      createdAt: 1,
      completedAt: 1,
    },
  },
];

// A sale is completed at once, because the student pays before the course opens.
const lineView = ({ _id, completedAt, ...line }) => ({
  id: _id.toString(),
  ...line,
  status: completedAt ? withdrawalStatus(completedAt) : 'completed',
});

// Every sale and withdrawal of the instructor, the newest first.
export async function listRecords(req, res) {
  const { from, to, type, page } = parseHistory(req.query, TYPES);
  const wanted = { instructor: req.user._id, ...createdBetween(from, to) };
  const withdrawals = { $unionWith: { coll: Withdrawal.collection.name, pipeline: withdrawalLines(wanted) } };
  const lines = {
    sale: () => Payment.aggregate(saleLines(wanted)),
    withdrawal: () => Withdrawal.aggregate(withdrawalLines(wanted)),
    all: () => Payment.aggregate([...saleLines(wanted), withdrawals]),
  }[type ?? 'all'];

  const [transactions, [count]] = await Promise.all([
    lines()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    lines().count('total'),
  ]);
  const total = count?.total ?? 0;
  res.json({ transactions: transactions.map(lineView), total, hasMore: page * PAGE_SIZE < total });
}
