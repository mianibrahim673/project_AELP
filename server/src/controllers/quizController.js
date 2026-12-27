import { QUIZ_RULES } from '../config/quizzes.js';
import Course from '../models/Course.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { HttpError } from '../utils/httpError.js';
import { parseQuiz, parseQuizCourse } from '../validators/quiz.js';
import { readId } from './ownCourse.js';

// The quizzes of an instructor. Like a live class, a quiz needs no review by an admin, and the status of
// the course does not matter.

const WITH_COURSE = { path: 'course', select: 'title' };
const notFound = () => new HttpError(404, 'Quiz not found');

const lineView = (quiz) => ({
  id: quiz.id,
  title: quiz.title,
  // null when the course was deleted at the same moment.
  course: quiz.course && { id: quiz.course.id, title: quiz.course.title },
  passPercent: quiz.passPercent,
  timeLimit: quiz.timeLimit,
  isOpen: quiz.isOpen,
  updatedAt: quiz.updatedAt,
});

// With the correct answers, so only for the instructor.
const fullView = (quiz) => ({
  ...lineView(quiz),
  shuffle: quiz.shuffle,
  showAnswers: quiz.showAnswers,
  questions: quiz.questions.map(({ text, options, correct }) => ({ text, options, correct })),
});

const ownCourses = (req) => Course.find({ instructor: req.user._id }).select('title').sort({ title: 1, _id: 1 });

// A quiz belongs to a course, and only the course knows its instructor. So the quiz of someone else is
// "not found".
async function findOwn(req) {
  const quiz = await Quiz.findById(readId(req.params.id, notFound())).populate({
    ...WITH_COURSE,
    match: { instructor: req.user._id },
  });
  if (!quiz?.course) throw notFound();
  return quiz;
}

// Last changed first.
export async function listQuizzes(req, res) {
  const courses = await ownCourses(req);
  const quizzes = await Quiz.find({ course: { $in: courses } })
    .sort({ updatedAt: -1, _id: -1 })
    .populate(WITH_COURSE);
  res.json({
    quizzes: quizzes.map((quiz) => ({ ...lineView(quiz), questions: quiz.questions.length })),
    courses: courses.map(({ id, title }) => ({ id, title })),
    rules: QUIZ_RULES,
  });
}

export async function openQuiz(req, res) {
  res.json({ quiz: fullView(await findOwn(req)), rules: QUIZ_RULES });
}

export async function addQuiz(req, res) {
  const course = parseQuizCourse(req.body);
  const details = parseQuiz(req.body);
  if (!(await Course.exists({ _id: course, instructor: req.user._id }))) {
    throw new HttpError(400, 'Please check the form', { course: 'Choose a course from the list' });
  }
  const { maxQuizzes } = QUIZ_RULES;
  if ((await Quiz.countDocuments({ course })) >= maxQuizzes) {
    throw new HttpError(409, `A course can have up to ${maxQuizzes} quizzes`);
  }
  const quiz = await Quiz.create({ ...details, course });
  res.status(201).json({ quiz: fullView(await quiz.populate(WITH_COURSE)) });
}

// Saves the whole quiz, so its questions always fit together. Students who have started it keep their copy.
export async function changeQuiz(req, res) {
  const { _id } = await findOwn(req);
  const quiz = await Quiz.findByIdAndUpdate(_id, parseQuiz(req.body), {
    returnDocument: 'after',
    runValidators: true,
  }).populate(WITH_COURSE);
  if (!quiz) throw notFound();
  res.json({ quiz: fullView(quiz) });
}

export async function deleteQuiz(req, res) {
  const { _id } = await findOwn(req);
  // Their results would be lost.
  if (await QuizAttempt.exists({ quiz: _id })) {
    throw new HttpError(409, 'Students have taken this quiz, so it cannot be deleted. You can close it for students.');
  }
  await Quiz.deleteOne({ _id });
  res.json({ deleted: true });
}
