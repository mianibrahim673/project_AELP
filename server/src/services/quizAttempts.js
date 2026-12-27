import { randomInt } from 'node:crypto';
import { QUIZ_RULES } from '../config/quizzes.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { HttpError } from '../utils/httpError.js';

const DUPLICATE_KEY = 11000;
const MINUTE = 60_000;

// Finishes the attempts whose time is over, with the answers that were saved until then. Call this before
// reading attempts: nothing runs by itself at the moment when the time ends.
export const closeOver = (filter) =>
  QuizAttempt.updateMany(
    { ...filter, running: true, endsAt: { $lte: new Date() } },
    [{ $set: { running: false, submittedAt: '$endsAt' } }],
    { updatePipeline: true },
  );

// The result of a finished attempt. Every question counts 1 mark. needed: the marks to pass.
export function resultOf({ id, questions, answers, passPercent, createdAt, submittedAt }) {
  const total = questions.length;
  const score = questions.filter(({ correct }, index) => answers[index] === correct).length;
  const needed = Math.ceil((total * passPercent) / 100);
  return {
    id,
    score,
    total,
    needed,
    passed: score >= needed,
    submittedAt,
    seconds: Math.round((submittedAt - createdAt) / 1000),
  };
}

// The result with the largest part of the marks, or null. The first one wins when two are the same.
export const bestOf = (results) =>
  results.reduce((best, one) => (!best || one.score / one.total > best.score / best.total ? one : best), null);

function shuffled(list) {
  const mixed = [...list];
  for (let index = mixed.length - 1; index > 0; index -= 1) {
    const other = randomInt(index + 1);
    [mixed[index], mixed[other]] = [mixed[other], mixed[index]];
  }
  return mixed;
}

// Starts an attempt, or gives back the running one. Its time never starts again.
export async function startAttempt(quiz, student) {
  const own = { quiz: quiz._id, student };
  await closeOver(own);
  const findRunning = () => QuizAttempt.findOne({ ...own, running: true });
  const running = await findRunning();
  if (running) return running;

  if (!quiz.isOpen) throw new HttpError(409, 'This quiz is closed');
  if ((await QuizAttempt.countDocuments(own)) >= QUIZ_RULES.maxAttempts) {
    throw new HttpError(409, `You can take a quiz up to ${QUIZ_RULES.maxAttempts} times`);
  }
  const questions = quiz.questions.map(({ text, options, correct }) => ({ text, options: [...options], correct }));
  const createdAt = new Date();
  try {
    return await QuizAttempt.create({
      ...own,
      course: quiz.course,
      questions: quiz.shuffle ? shuffled(questions) : questions,
      passPercent: quiz.passPercent,
      answers: questions.map(() => null),
      createdAt,
      endsAt: quiz.timeLimit && new Date(createdAt.getTime() + quiz.timeLimit * MINUTE),
    });
  } catch (error) {
    // Two clicks at the same moment: the other one has started it.
    const other = error.code === DUPLICATE_KEY && (await findRunning());
    if (!other) throw error;
    return other;
  }
}

// Saves the answers of a running attempt while there is time, and with submit: true also finishes it.
// Returns whether it was saved.
export async function writeAnswers(attempt, answers, { submit = false } = {}) {
  const now = new Date();
  const { matchedCount } = await QuizAttempt.updateOne(
    { _id: attempt._id, running: true, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] },
    { answers, ...(submit && { running: false, submittedAt: now }) },
  );
  return matchedCount === 1;
}

// The quizzes of a course for one student: the open ones, and closed ones that the student has taken.
export async function quizzesFor(student, course) {
  await closeOver({ student, course });
  const attempts = await QuizAttempt.find({ student, course }).sort({ createdAt: 1 });
  const quizzes = await Quiz.find({
    course,
    $or: [{ isOpen: true }, { _id: { $in: attempts.map(({ quiz }) => quiz) } }],
  }).sort({ createdAt: 1, _id: 1 });
  return quizzes.map((quiz) => {
    const own = attempts.filter((attempt) => attempt.quiz.equals(quiz._id));
    const best = bestOf(own.filter(({ running }) => !running).map(resultOf));
    return {
      id: quiz.id,
      title: quiz.title,
      questions: quiz.questions.length,
      timeLimit: quiz.timeLimit,
      isOpen: quiz.isOpen,
      isRunning: own.some(({ running }) => running),
      best: best && { score: best.score, total: best.total, passed: best.passed },
    };
  });
}

// The quiz average of each student of a course: a Map from user id (text) to percent. Only the best
// result of each quiz counts, and only quizzes that the student has taken.
export async function quizAverages(course) {
  await closeOver({ course });
  const attempts = await QuizAttempt.find({ course, running: false }).select('-questions.text -questions.options');
  // { [student]: { [quiz]: the best part of the marks, from 0 to 1 } }
  const best = {};
  for (const attempt of attempts) {
    const { score, total } = resultOf(attempt);
    const own = (best[attempt.student] ??= {});
    own[attempt.quiz] = Math.max(own[attempt.quiz] ?? 0, score / total);
  }
  return new Map(
    Object.entries(best).map(([student, own]) => {
      const parts = Object.values(own);
      return [student, Math.round((100 * parts.reduce((sum, part) => sum + part, 0)) / parts.length)];
    }),
  );
}
