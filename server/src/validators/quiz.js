import { QUIZ_RULES } from '../config/quizzes.js';
import { HttpError } from '../utils/httpError.js';
import { text } from '../utils/text.js';
import { isId, lengthProblem, refuseProblems } from './fields.js';

const { maxQuestions, maxQuestion, minOptions, maxOptions, maxOption, maxMinutes } = QUIZ_RULES;
const list = (value) => (Array.isArray(value) ? value : []);
const isBetween = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

const toQuestion = (question) => ({
  text: text(question?.text),
  options: list(question?.options).map((option) => text(option).replace(/\s+/g, ' ')),
  correct: question?.correct,
});

function questionProblem({ text: question, options, correct }) {
  if (!question) return 'Write the question';
  if (question.length > maxQuestion) return `Use up to ${maxQuestion} characters for the question`;
  if (options.length < minOptions) return `Add at least ${minOptions} options`;
  if (options.length > maxOptions) return `Use up to ${maxOptions} options`;
  if (options.some((option) => !option)) return 'Fill in every option, or remove the empty one';
  if (options.some((option) => option.length > maxOption)) return `Use up to ${maxOption} characters for an option`;
  if (new Set(options.map((option) => option.toLowerCase())).size < options.length) return 'Two options are the same';
  return isBetween(correct, 0, options.length - 1) ? null : 'Choose the correct option';
}

// Returns the known fields. The problem of a question is in the field "question-0", "question-1" and so on.
export function parseQuiz(body) {
  const title = text(body?.title).replace(/\s+/g, ' ');
  const questions = list(body?.questions).slice(0, maxQuestions + 1).map(toQuestion);
  const { passPercent, isOpen, shuffle, showAnswers } = body ?? {};
  const timeLimit = body?.timeLimit ?? null;

  let amount = null;
  if (questions.length === 0) amount = 'Add at least one question';
  if (questions.length > maxQuestions) amount = `A quiz can have up to ${maxQuestions} questions`;
  refuseProblems({
    title: lengthProblem(title, 3, 100),
    passPercent: isBetween(passPercent, 1, 100) ? null : 'Enter a whole number from 1 to 100',
    timeLimit:
      timeLimit === null || isBetween(timeLimit, 1, maxMinutes) ? null : `Enter 1 to ${maxMinutes} minutes, or nothing`,
    questions: amount,
    ...Object.fromEntries(questions.map((question, index) => [`question-${index}`, questionProblem(question)])),
  });
  return {
    ...{ title, questions, passPercent, timeLimit },
    isOpen: isOpen === true,
    shuffle: shuffle === true,
    showAnswers: showAnswers === true,
  };
}

// The answers of a student: for each question the position of an option, or null.
export function parseAnswers(body, questions) {
  const answers = body?.answers;
  const isFine =
    Array.isArray(answers) &&
    answers.length === questions.length &&
    answers.every((answer, index) => answer === null || isBetween(answer, 0, questions[index].options.length - 1));
  if (!isFine) throw new HttpError(400, 'Reload the page and try again');
  return answers;
}

// The course is chosen once. The controller checks that it belongs to the user.
export function parseQuizCourse(body) {
  const course = text(body?.course);
  refuseProblems({ course: isId(course) ? null : 'Choose a course' });
  return course;
}
