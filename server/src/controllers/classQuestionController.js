import ClassQuestion from '../models/ClassQuestion.js';
import LiveClass from '../models/LiveClass.js';
import { listQuestions } from '../services/classQuestions.js';
import { HttpError } from '../utils/httpError.js';
import { classView, notFound, ownClass, WITH_COURSE } from './liveClassController.js';
import { readId } from './ownCourse.js';

const questionNotFound = () => new HttpError(404, 'Question not found');

// The questions of a class for its instructor. The student's side is in classRoomController.js.

async function findOwn(req) {
  const liveClass = await LiveClass.findOne(ownClass(req)).populate(WITH_COURSE);
  if (!liveClass) throw notFound();
  return liveClass;
}

const sendQuestions = async (res, liveClass) => res.json({ questions: await listQuestions(liveClass._id) });

// Also after the class, so a question that was missed can be answered later.
export async function openQuestions(req, res) {
  const liveClass = await findOwn(req);
  res.json({ liveClass: classView(liveClass), questions: await listQuestions(liveClass._id) });
}

const wanted = (req, liveClass) => ({ _id: readId(req.params.questionId, questionNotFound()), liveClass: liveClass._id });

export async function markQuestion(req, res) {
  const isAnswered = req.body?.isAnswered;
  if (typeof isAnswered !== 'boolean') throw new HttpError(400, 'Choose yes or no');
  const liveClass = await findOwn(req);
  const { matchedCount } = await ClassQuestion.updateOne(wanted(req, liveClass), {
    answeredAt: isAnswered ? new Date() : null,
  });
  if (matchedCount === 0) throw questionNotFound();
  await sendQuestions(res, liveClass);
}

// For a text that does not belong in a class, because all students can read it.
export async function removeQuestion(req, res) {
  const liveClass = await findOwn(req);
  const { deletedCount } = await ClassQuestion.deleteOne(wanted(req, liveClass));
  if (deletedCount === 0) throw questionNotFound();
  await sendQuestions(res, liveClass);
}
