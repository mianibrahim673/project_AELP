import { TASK_RULES } from '../config/tasks.js';
import { text } from '../utils/text.js';
import { dayProblem, isId, lengthProblem, refuseProblems } from './fields.js';

const { minInstructions, maxInstructions, maxMarks } = TASK_RULES;

// Returns the known fields. saved: the task before the change, whose due date may be over already.
export function parseTask(body, saved) {
  const title = text(body?.title).replace(/\s+/g, ' ');
  const instructions = text(body?.instructions);
  const dueOn = text(body?.dueOn);
  const marks = body?.marks;
  refuseProblems({
    title: lengthProblem(title, 3, 100),
    instructions: lengthProblem(instructions, minInstructions, maxInstructions),
    dueOn: dueOn ? dayProblem(dueOn, saved?.dueOn) : 'Choose a date',
    marks:
      Number.isInteger(marks) && marks >= 1 && marks <= maxMarks ? null : `Enter a whole number from 1 to ${maxMarks}`,
  });
  return { title, instructions, dueOn, marks, isOpen: body.isOpen === true };
}

// The course is chosen once. The controller checks that it belongs to the user.
export function parseTaskCourse(body) {
  const course = text(body?.course);
  refuseProblems({ course: isId(course) ? null : 'Choose a course' });
  return course;
}
