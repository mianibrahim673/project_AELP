import { REFUND_REASONS } from '../config/refunds.js';
import { text } from '../utils/text.js';
import { optionalProblem, refuseProblems } from './fields.js';

export function parseRefund(body) {
  const reason = text(body?.reason);
  const details = text(body?.details);
  refuseProblems({
    reason: REFUND_REASONS.includes(reason) ? null : 'Choose a reason',
    details: optionalProblem(details, 3, 1000),
  });
  return { reason, details };
}
