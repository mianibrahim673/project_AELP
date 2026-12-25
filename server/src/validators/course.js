import { LEVELS } from '../config/courses.js';
import { text } from '../utils/text.js';
import { isId, lengthProblem, refuseProblems } from './fields.js';

const MAX_DESCRIPTION = 3000;
const MAX_OUTCOMES = 10;

// Returns { outcomes, problem }. The order stays as it was sent.
function readOutcomes(value) {
  // A missing list is refused and not read as empty, because an empty list deletes what was saved.
  if (!Array.isArray(value)) return { problem: 'Send a list of learning outcomes' };
  if (value.length > MAX_OUTCOMES) return { problem: `Add up to ${MAX_OUTCOMES} outcomes` };

  const outcomes = value.map((outcome) => text(outcome).replace(/\s+/g, ' '));
  const wrong = outcomes.findIndex((outcome) => lengthProblem(outcome, 3, 150));
  if (wrong >= 0) return { problem: `Outcome ${wrong + 1}: use 3 to 150 characters` };
  if (new Set(outcomes.map((outcome) => outcome.toLowerCase())).size < outcomes.length) {
    return { problem: 'Add each outcome only once' };
  }
  return { outcomes, problem: null };
}

// Returns only the known fields. The owner, the status and the cover never come from the form.
// The description and the outcomes may be empty in a draft. See services/courseReadiness.js.
export function parseCourse(body) {
  const title = text(body?.title);
  const description = text(body?.description);
  const category = text(body?.category);
  const level = text(body?.level);
  const { outcomes, problem } = readOutcomes(body?.outcomes);

  refuseProblems({
    title: lengthProblem(title, 3, 100),
    description: description.length > MAX_DESCRIPTION ? `Use up to ${MAX_DESCRIPTION} characters` : null,
    category: isId(category) ? null : 'Choose a category',
    level: LEVELS.includes(level) ? null : 'Choose a level',
    outcomes: problem,
  });

  return { title, description, category, level, outcomes };
}
