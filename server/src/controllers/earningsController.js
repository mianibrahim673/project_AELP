import { PRICE_RULES } from '../config/courses.js';
import { readEarnings } from '../services/earnings.js';

export async function openEarnings(req, res) {
  res.json({ ...(await readEarnings(req.user._id)), feePercent: PRICE_RULES.feePercent });
}
