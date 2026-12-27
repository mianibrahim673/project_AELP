import { QUIZ_RULES } from '../config/quizzes.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { findEnrolledCourse } from '../services/enrollment.js';
import { closeOver, resultOf, startAttempt, writeAnswers } from '../services/quizAttempts.js';
import { HttpError } from '../utils/httpError.js';
import { parseAnswers } from '../validators/quiz.js';
import { readId } from './ownCourse.js';

// Taking a quiz as an enrolled student. The correct answers are only in reviewView, after submitting.

const notFound = () => new HttpError(404, 'Quiz not found');

// A running attempt. The website shows the time with now, because the clock of a computer can be wrong.
const runView = ({ id, questions, answers, endsAt }) => ({
  id,
  questions: questions.map(({ text, options }) => ({ text, options })),
  answers,
  endsAt,
  now: new Date(),
});

const reviewView = ({ questions, answers }) =>
  questions.map(({ text, options, correct }, index) => ({
    text,
    answer: options[answers[index]] ?? null,
    correct: options[correct],
    isRight: answers[index] === correct,
  }));

// Every request below goes through this, so only enrolled students get a quiz.
async function findQuiz(req, id) {
  const quiz = await Quiz.findById(id);
  const found = quiz && (await findEnrolledCourse(req.user._id, quiz.course));
  if (!found) throw notFound();
  return { quiz, course: found.course };
}

async function findAttempt(req) {
  const own = { _id: readId(req.params.id, notFound()), student: req.user._id };
  await closeOver(own);
  const attempt = await QuizAttempt.findOne(own);
  if (!attempt) throw notFound();
  return { attempt, ...(await findQuiz(req, attempt.quiz)) };
}

// What the student sees before starting. The questions come after the start, when the time runs.
export async function openStudentQuiz(req, res) {
  const { quiz, course } = await findQuiz(req, readId(req.params.id, notFound()));
  const own = { quiz: quiz._id, student: req.user._id };
  await closeOver(own);
  const attempts = await QuizAttempt.find(own).sort({ createdAt: -1 });
  // A closed quiz is only there for students who have started it before.
  if (!quiz.isOpen && attempts.length === 0) throw notFound();
  const running = attempts.find((attempt) => attempt.running);
  res.json({
    quiz: {
      id: quiz.id,
      title: quiz.title,
      course: { id: course.id, title: course.title },
      questions: quiz.questions.length,
      passPercent: quiz.passPercent,
      timeLimit: quiz.timeLimit,
      canStart: quiz.isOpen && attempts.length < QUIZ_RULES.maxAttempts,
      isOpen: quiz.isOpen,
      maxAttempts: QUIZ_RULES.maxAttempts,
    },
    attempt: running ? runView(running) : null,
    results: attempts.filter((attempt) => !attempt.running).map(resultOf),
  });
}

export async function startQuiz(req, res) {
  const { quiz } = await findQuiz(req, readId(req.params.id, notFound()));
  res.json({ attempt: runView(await startAttempt(quiz, req.user._id)) });
}

export async function saveQuizAnswers(req, res) {
  const { attempt } = await findAttempt(req);
  if (!(await writeAnswers(attempt, parseAnswers(req.body, attempt.questions)))) {
    throw new HttpError(409, 'This quiz is already finished', undefined, 'QUIZ_FINISHED');
  }
  res.json({ saved: true });
}

// When the time is over or the quiz was submitted before, the saved answers count and these do not.
export async function submitQuiz(req, res) {
  const { attempt } = await findAttempt(req);
  await writeAnswers(attempt, parseAnswers(req.body, attempt.questions), { submit: true });
  await closeOver({ _id: attempt._id });
  res.json({ submitted: true });
}

export async function openQuizResult(req, res) {
  const { attempt, quiz, course } = await findAttempt(req);
  if (attempt.running) throw new HttpError(409, 'Submit the quiz first');
  const tries = await QuizAttempt.countDocuments({ quiz: quiz._id, student: req.user._id });
  res.json({
    quiz: {
      id: quiz.id,
      title: quiz.title,
      course: { id: course.id, title: course.title },
      canStart: quiz.isOpen && tries < QUIZ_RULES.maxAttempts,
    },
    result: resultOf(attempt),
    // null: the instructor does not show the answers.
    review: quiz.showAnswers ? reviewView(attempt) : null,
  });
}
