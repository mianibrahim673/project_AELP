import { TRANSACTION_TYPES, WALLET_RULES } from '../config/wallet.js';
import { isDay } from '../utils/day.js';
import { HttpError } from '../utils/httpError.js';
import { text } from '../utils/text.js';
import { refuseProblems } from './fields.js';

const MAX_PAGE = 1000;

export function parseRequestId(body) {
  const requestId = text(body?.requestId);
  if (!/^[a-f\d]{32}$/.test(requestId)) throw new HttpError(400, 'Reload the page and try again');
  return requestId;
}

export function parseDeposit(body) {
  const amount = body?.amount;
  const { minDeposit, maxDeposit } = WALLET_RULES;
  const isFine = Number.isInteger(amount) && amount >= minDeposit && amount <= maxDeposit;
  refuseProblems({
    amount: isFine
      ? null
      : `Enter whole rupees from ${minDeposit.toLocaleString('en-US')} to ${maxDeposit.toLocaleString('en-US')}`,
  });
  return { amount, requestId: parseRequestId(body) };
}

// The filters in the address. A wrong value counts as not given.
export function parseHistory(query) {
  const day = (value) => (isDay(text(value)) ? text(value) : null);
  const type = text(query.type);
  const page = Number(text(query.page));
  return {
    from: day(query.from),
    to: day(query.to),
    type: TRANSACTION_TYPES.includes(type) ? type : null,
    page: Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1,
  };
}
