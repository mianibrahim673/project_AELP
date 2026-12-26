import { WITHDRAWAL_RULES } from '../config/withdrawals.js';
import Withdrawal from '../models/Withdrawal.js';
import { readBalances, withdraw } from '../services/withdrawal.js';
import { parseWithdrawal } from '../validators/withdrawal.js';

const RECENT = 5;

export const withdrawalStatus = (completedAt) => (completedAt > new Date() ? 'pending' : 'completed');

const withdrawalView = ({ id, amount, method, lastDigits, createdAt, completedAt }) => ({
  id,
  amount,
  method,
  lastDigits,
  createdAt,
  status: withdrawalStatus(completedAt),
});

export async function openWithdrawals(req, res) {
  const instructor = req.user._id;
  const [balances, withdrawals] = await Promise.all([
    readBalances(instructor),
    Withdrawal.find({ instructor }).sort({ createdAt: -1, _id: -1 }).limit(RECENT),
  ]);
  res.json({ ...balances, withdrawals: withdrawals.map(withdrawalView), rules: WITHDRAWAL_RULES });
}

export async function addWithdrawal(req, res) {
  await withdraw(req.user._id, parseWithdrawal(req.body));
  await openWithdrawals(req, res);
}
