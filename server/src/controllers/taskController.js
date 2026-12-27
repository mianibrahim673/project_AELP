import { TASK_RULES } from '../config/tasks.js';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import { findEnrolledCourse } from '../services/enrollment.js';
import { HttpError } from '../utils/httpError.js';
import { parseTask, parseTaskCourse } from '../validators/task.js';
import { readId } from './ownCourse.js';

// The assignments and projects of an instructor, and one of them for a student. Like a quiz, they need no
// review by an admin.

const WITH_COURSE = { path: 'course', select: 'title' };
const notFound = () => new HttpError(404, 'This assignment or project was not found');

// What an instructor and a student see.
const detailsView = ({ id, kind, title, instructions, dueOn, marks, criteria, passMarks }) => ({
  ...{ id, kind, title, instructions, dueOn, marks, passMarks },
  criteria: criteria.map(({ name, marks: part }) => ({ name, marks: part })),
});

const taskView = (task) => ({
  ...detailsView(task),
  // null when the course was deleted at the same moment.
  course: task.course && { id: task.course.id, title: task.course.title },
  isOpen: task.isOpen,
  updatedAt: task.updatedAt,
});

// A task belongs to a course, and only the course knows its instructor. So the task of someone else is
// "not found".
async function findOwn(req) {
  const task = await Task.findById(readId(req.params.id, notFound())).populate({
    ...WITH_COURSE,
    match: { instructor: req.user._id },
  });
  if (!task?.course) throw notFound();
  return task;
}

// The latest due date first.
export async function listTasks(req, res) {
  const courses = await Course.find({ instructor: req.user._id }).select('title').sort({ title: 1, _id: 1 });
  const tasks = await Task.find({ course: { $in: courses } })
    .sort({ dueOn: -1, _id: -1 })
    .populate(WITH_COURSE);
  res.json({
    tasks: tasks.map(taskView),
    courses: courses.map(({ id, title }) => ({ id, title })),
    rules: TASK_RULES,
  });
}

export async function openTask(req, res) {
  res.json({ task: taskView(await findOwn(req)), rules: TASK_RULES });
}

export async function addTask(req, res) {
  const course = parseTaskCourse(req.body);
  const details = parseTask(req.body);
  if (!(await Course.exists({ _id: course, instructor: req.user._id }))) {
    throw new HttpError(400, 'Please check the form', { course: 'Choose a course from the list' });
  }
  const { maxTasks } = TASK_RULES;
  if ((await Task.countDocuments({ course })) >= maxTasks) {
    throw new HttpError(409, `A course can have up to ${maxTasks} assignments and projects`);
  }
  const task = await Task.create({ ...details, course });
  res.status(201).json({ task: taskView(await task.populate(WITH_COURSE)) });
}

export async function changeTask(req, res) {
  const saved = await findOwn(req);
  const task = await Task.findByIdAndUpdate(saved._id, parseTask(req.body, saved), {
    returnDocument: 'after',
    runValidators: true,
  }).populate(WITH_COURSE);
  if (!task) throw notFound();
  res.json({ task: taskView(task) });
}

export async function deleteTask(req, res) {
  const { _id } = await findOwn(req);
  await Task.deleteOne({ _id });
  res.json({ deleted: true });
}

// Only for an enrolled student, and only while the instructor shows it.
export async function openStudentTask(req, res) {
  const task = await Task.findOne({ _id: readId(req.params.id, notFound()), isOpen: true });
  const found = task && (await findEnrolledCourse(req.user._id, task.course));
  if (!found) throw notFound();
  const { id, title } = found.course;
  res.json({ task: { ...detailsView(task), course: { id, title } } });
}
