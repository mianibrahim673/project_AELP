import { text } from '../utils/text.js';
import { lengthProblem, refuseProblems } from './fields.js';

export function parseGroup(body) {
  const name = text(body?.name).replace(/\s+/g, ' ');
  refuseProblems({ name: lengthProblem(name, 2, 40) });
  return { name, key: name.toLowerCase() };
}
