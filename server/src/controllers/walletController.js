import { TRANSACTION_TYPES, WALLET_RULES } from '../config/wallet.js';
import { REFUND_RULES } from '../config/refunds.js';
import Refund from '../models/Refund.js';
import Transaction from '../models/Transaction.js';
import { addDemoMoney, readBalance } from '../services/wallet.js';
import { createdBetween } from '../utils/day.js';
import { refundView } from './refundController.js';
import { parseDeposit, parseHistory } from '../validators/wallet.js';

const RECENT = 4;
const REFUNDS_SHOWN = 10;
const PAGE_SIZE = 20;
const NEWEST = { createdAt: -1, _id: -1 };

// course: the id of the bought course, or null.
const transactionView = ({ id, type, title, amount, course = null, createdAt }) => ({
  id,
  type,
  title,
  amount,
  course,
  createdAt,
});

export async function openWallet(req, res) {
  const user = req.user._id;
  const [balance, recent, refunds] = await Promise.all([
    readBalance(user),
    Transaction.find({ user }).sort(NEWEST).limit(RECENT),
    Refund.find({ student: user }).sort(NEWEST).limit(REFUNDS_SHOWN),
  ]);
  res.json({
    balance,
    recent: recent.map(transactionView),
    refunds: refunds.map(refundView),
    rules: WALLET_RULES,
    refundRules: REFUND_RULES,
  });
}

export async function addMoney(req, res) {
  res.json({ balance: await addDemoMoney(req.user._id, parseDeposit(req.body)) });
}

export async function listTransactions(req, res) {
  const { from, to, type, page } = parseHistory(req.query, TRANSACTION_TYPES);
  const wanted = { user: req.user._id, ...(type && { type }), ...createdBetween(from, to) };
  const [transactions, total] = await Promise.all([
    Transaction.find(wanted)
      .sort(NEWEST)
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Transaction.countDocuments(wanted),
  ]);
  res.json({ transactions: transactions.map(transactionView), total, hasMore: page * PAGE_SIZE < total });
}
