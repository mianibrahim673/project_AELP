import { QUESTION_RULES } from '../config/liveClasses.js';
import ClassQuestion from '../models/ClassQuestion.js';
import { HttpError } from '../utils/httpError.js';

const DUPLICATE_KEY = 11000;

// The questions of a class, the oldest first. viewer: the student who looks, or null for the instructor.
export async function listQuestions(liveClass, viewer = null) {
  const questions = await ClassQuestion.find({ liveClass })
    .sort({ createdAt: -1, _id: -1 })
    .limit(QUESTION_RULES.shown)
    .populate('student', 'fullName');
  return questions.reverse().map(({ id, student, text, answeredAt, createdAt }) => ({
    id,
    name: student?.fullName ?? 'Deleted account',
    isMine: Boolean(viewer && student?._id.equals(viewer)),
    text,
    isAnswered: Boolean(answeredAt),
    askedAt: createdAt,
  }));
}

// Sending the same requestId again changes nothing.
export async function askQuestion(liveClass, student, { text, requestId }) {
  const { maxEach } = QUESTION_RULES;
  if (await ClassQuestion.exists({ liveClass, student, requestId })) return;
  if ((await ClassQuestion.countDocuments({ liveClass, student })) >= maxEach) {
    throw new HttpError(409, `You can ask up to ${maxEach} questions in one class`);
  }
  try {
    await ClassQuestion.create({ liveClass, student, text, requestId });
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
  }
}
