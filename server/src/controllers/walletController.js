import { WALLET_RULES } from '../config/wallet.js';
import Transaction from '../models/Transaction.js';
import { addDemoMoney, readBalance } from '../services/wallet.js';
import { momentInPakistan } from '../utils/day.js';
import { parseDeposit, parseHistory } from '../validators/wallet.js';

const RECENT = 4;
const PAGE_SIZE = 20;
const DAY_MS = 24 * 60 * 60 * 1000;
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
  const [balance, recent] = await Promise.all([
    readBalance(user),
    Transaction.find({ user }).sort(NEWEST).limit(RECENT),
  ]);
  res.json({ balance, recent: recent.map(transactionView), rules: WALLET_RULES });
}

export async function addMoney(req, res) {
  res.json({ balance: await addDemoMoney(req.user._id, parseDeposit(req.body)) });
}

export async function listTransactions(req, res) {
  const { from, to, type, page } = parseHistory(req.query);
  const wanted = { user: req.user._id };
  if (type) wanted.type = type;
  if (from || to) {
    wanted.createdAt = {
      ...(from && { $gte: momentInPakistan(from, '00:00') }),
      // The whole last day belongs to it.
      ...(to && { $lt: new Date(momentInPakistan(to, '00:00').getTime() + DAY_MS) }),
    };
  }
  const [transactions, total] = await Promise.all([
    Transaction.find(wanted)
      .sort(NEWEST)
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Transaction.countDocuments(wanted),
  ]);
  res.json({ transactions: transactions.map(transactionView), total, hasMore: page * PAGE_SIZE < total });
}
