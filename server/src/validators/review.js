import { text } from '../utils/text.js';
import { lengthProblem, refuseProblems } from './fields.js';

// The version that the admin has read. See versionOf in reviewController.js.
export const parseVersion = (body) => text(body?.version);

// What the instructor must change.
export function parseReason(body) {
  const reason = text(body?.reason);
  refuseProblems({ reason: lengthProblem(reason, 10, 1000) });
  return reason;
}
