import { PRICE_RULES } from '../config/courses.js';
import { readEarnings } from '../services/earnings.js';
import { readBalances } from '../services/withdrawal.js';

export async function openEarnings(req, res) {
  const [earnings, balances] = await Promise.all([readEarnings(req.user._id), readBalances(req.user._id)]);
  res.json({ ...earnings, ...balances, feePercent: PRICE_RULES.feePercent });
}
