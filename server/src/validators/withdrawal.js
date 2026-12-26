import { WITHDRAWAL_METHODS, WITHDRAWAL_RULES } from '../config/withdrawals.js';
import { text } from '../utils/text.js';
import { refuseProblems } from './fields.js';
import { parseRequestId } from './wallet.js';

export function parseWithdrawal(body) {
  const amount = body?.amount;
  const method = text(body?.method);
  const lastDigits = text(body?.lastDigits);
  const { minAmount } = WITHDRAWAL_RULES;

  refuseProblems({
    amount:
      Number.isSafeInteger(amount) && amount >= minAmount
        ? null
        : `Enter whole rupees, at least ${minAmount.toLocaleString('en-US')}`,
    method: WITHDRAWAL_METHODS.includes(method) ? null : 'Choose where to send it',
    lastDigits: /^\d{4}$/.test(lastDigits) ? null : 'Enter only the last 4 digits',
  });

  return { amount, method, lastDigits, requestId: parseRequestId(body) };
}
