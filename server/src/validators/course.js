import { LEVELS } from '../config/courses.js';
import { text } from '../utils/text.js';
import { isId, lengthProblem, refuseProblems } from './fields.js';

// Returns only the known fields. The owner and the status never come from the form.
export function parseCourse(body) {
  const title = text(body?.title);
  const category = text(body?.category);
  const level = text(body?.level);

  refuseProblems({
    title: lengthProblem(title, 3, 100),
    category: isId(category) ? null : 'Choose a category',
    level: LEVELS.includes(level) ? null : 'Choose a level',
  });

  return { title, category, level };
}
