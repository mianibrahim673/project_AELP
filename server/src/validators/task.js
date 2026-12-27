import { TASK_KINDS, TASK_RULES } from '../config/tasks.js';
import { text } from '../utils/text.js';
import { dayProblem, isId, lengthProblem, refuseProblems } from './fields.js';

const { minInstructions, maxInstructions, maxMarks, maxCriteria, maxCriterion } = TASK_RULES;
const isBetween = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

function criteriaProblem(criteria, total) {
  if (criteria.length === 0) return 'Add at least one criterion';
  if (criteria.length > maxCriteria) return `Use up to ${maxCriteria} criteria`;
  if (criteria.some(({ name }) => lengthProblem(name, 2, maxCriterion))) {
    return `Use 2 to ${maxCriterion} characters for each criterion`;
  }
  if (new Set(criteria.map(({ name }) => name.toLowerCase())).size < criteria.length) return 'Two criteria are the same';
  if (!criteria.every(({ marks }) => isBetween(marks, 1, maxMarks))) return 'Enter whole marks for each criterion';
  return total > maxMarks ? `Use up to ${maxMarks} marks together` : null;
}

// The marks of an assignment are one number. Those of a project come from its criteria.
function parseMarks(body, kind) {
  if (kind === 'assignment') {
    const marks = body?.marks;
    const problem = isBetween(marks, 1, maxMarks) ? null : `Enter a whole number from 1 to ${maxMarks}`;
    return { values: { marks, criteria: [], passMarks: null }, problems: { marks: problem } };
  }
  const criteria = (Array.isArray(body?.criteria) ? body.criteria : [])
    .slice(0, maxCriteria + 1)
    .map((one) => ({ name: text(one?.name).replace(/\s+/g, ' '), marks: one?.marks }));
  const marks = criteria.reduce((sum, one) => sum + one.marks, 0);
  const passMarks = body?.passMarks;
  const wrong = criteriaProblem(criteria, marks);
  return {
    values: { marks, criteria, passMarks },
    problems: {
      criteria: wrong,
      // Without a total there is nothing to compare with.
      passMarks: wrong || isBetween(passMarks, 1, marks) ? null : `Enter a whole number from 1 to ${marks}`,
    },
  };
}

// Returns the known fields. saved: the task before the change. Its due date may be over already, and its
// kind stays.
export function parseTask(body, saved) {
  const kind = saved ? saved.kind : text(body?.kind);
  refuseProblems({ kind: TASK_KINDS.includes(kind) ? null : 'Choose an assignment or a project' });
  const title = text(body?.title).replace(/\s+/g, ' ');
  const instructions = text(body?.instructions);
  const dueOn = text(body?.dueOn);
  const { values, problems } = parseMarks(body, kind);
  refuseProblems({
    title: lengthProblem(title, 3, 100),
    instructions: lengthProblem(instructions, minInstructions, maxInstructions),
    dueOn: dueOn ? dayProblem(dueOn, saved?.dueOn) : 'Choose a date',
    ...problems,
  });
  return { kind, title, instructions, dueOn, ...values, isOpen: body.isOpen === true };
}

// The course is chosen once. The controller checks that it belongs to the user.
export function parseTaskCourse(body) {
  const course = text(body?.course);
  refuseProblems({ course: isId(course) ? null : 'Choose a course' });
  return course;
}
