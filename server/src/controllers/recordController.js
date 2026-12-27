import Payment from '../models/Payment.js';
import Refund from '../models/Refund.js';
import Withdrawal from '../models/Withdrawal.js';
import { EARNED } from '../services/earnings.js';
import { createdBetween } from '../utils/day.js';
import { parseHistory } from '../validators/wallet.js';
import { withdrawalStatus } from './withdrawalController.js';

const PAGE_SIZE = 20;
// sale: a student has bought a course. refund: a student got the money of a sale back. The website has the same types in config/wallet.js.
const TYPES = ['sale', 'refund', 'withdrawal'];

// The kinds of records become lines of the same form, so the database can sort them together.
const saleLines = (wanted) => [
  { $match: wanted },
  { $project: { type: 'sale', title: '$courseTitle', price: 1, fee: 1, amount: EARNED, createdAt: 1 } },
];
// A refund removes the payment, so its sale comes from the copy in the request.
const refundedSaleLines = ({ instructor, ...days }) => [
  { $match: { instructor, status: 'approved' } },
  { $set: { _id: '$payment', createdAt: '$paidAt' } },
  ...saleLines(days),
];
const refundLines = ({ instructor, ...days }) => [
  { $match: { instructor, status: 'approved' } },
  { $set: { createdAt: '$decidedAt' } },
  { $match: days },
  {
    $project: {
      type: 'refund',
      title: '$courseTitle',
      price: { $multiply: ['$price', -1] },
      fee: { $multiply: ['$fee', -1] },
      amount: { $multiply: [EARNED, -1] },
      createdAt: 1,
    },
  },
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

// Every sale, refund and withdrawal of the instructor, the newest first.
export async function listRecords(req, res) {
  const { from, to, type, page } = parseHistory(req.query, TYPES);
  const wanted = { instructor: req.user._id, ...createdBetween(from, to) };
  const plus = (Model, pipeline) => ({ $unionWith: { coll: Model.collection.name, pipeline } });
  const sales = [...saleLines(wanted), plus(Refund, refundedSaleLines(wanted))];
  const lines = {
    sale: () => Payment.aggregate(sales),
    refund: () => Refund.aggregate(refundLines(wanted)),
    withdrawal: () => Withdrawal.aggregate(withdrawalLines(wanted)),
    all: () =>
      Payment.aggregate([
        ...sales,
        plus(Refund, refundLines(wanted)),
        plus(Withdrawal, withdrawalLines(wanted)),
      ]),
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
