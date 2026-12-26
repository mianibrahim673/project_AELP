import mongoose from 'mongoose';
import { LESSON_RULES } from '../config/courses.js';
import Course from '../models/Course.js';
import { privateStorage, wasStopped } from '../services/storage.js';
import { checkVideoFile } from '../services/videoFile.js';
import { HttpError } from '../utils/httpError.js';
import { parseLesson, parseOutline, parsePreview, parseSection } from '../validators/lesson.js';
import { readUploadHeaders } from '../validators/upload.js';
import { lessonNotFound, sendVideo } from './courseFiles.js';
import { notDraft, notFound, ownCourse, ownDraft, readId } from './ownCourse.js';

// Every change is one step in the database that also checks that the course is a draft. So nothing
// can slip in after the course was submitted, and two changes at once do not undo each other.
// Only the free preview can also change later, see changePreview.

const { maxSections, maxLessons, maxTotalMegabytes } = LESSON_RULES;
const MAX_TOTAL = maxTotalMegabytes * 1024 * 1024;
const sectionNotFound = () => new HttpError(404, 'Section not found');
const wrongSection = () =>
  new HttpError(400, 'Please check the form', { section: 'This section is not there any more' });

const lessonView = (lesson) => ({
  id: lesson.id,
  title: lesson.title,
  section: lesson.section,
  availableFrom: lesson.availableFrom,
  freePreview: lesson.freePreview,
  // null while there is no video.
  video: lesson.file && {
    name: lesson.name,
    size: lesson.size,
    duration: lesson.duration,
    uploadedAt: lesson.uploadedAt,
  },
});

// The sections and lessons in their order.
export const outlineView = (course) => ({
  sections: course.sections.map(({ id, title }) => ({ id, title })),
  lessons: course.lessons.map(lessonView),
});

const AFTER = { returnDocument: 'after', runValidators: true };
const sectionId = (req) => readId(req.params.sectionId, sectionNotFound());
const lessonId = (req) => readId(req.params.lessonId, lessonNotFound());

// The error when a change found nothing: the given one, unless there is no such draft at all.
const refusal = async (own, error) => ((await Course.exists(own)) ? error : notDraft(own));

export async function addSection(req, res) {
  const own = ownDraft(req);
  const section = parseSection(req.body);
  const course = await Course.findOneAndUpdate(
    { ...own, [`sections.${maxSections - 1}`]: { $exists: false } },
    { $push: { sections: section } },
    AFTER,
  );
  if (!course) throw await refusal(own, new HttpError(409, `A course can have up to ${maxSections} sections`));
  res.status(201).json(outlineView(course));
}

export async function changeSection(req, res) {
  const own = ownDraft(req);
  const id = sectionId(req);
  const { title } = parseSection(req.body);
  const course = await Course.findOneAndUpdate(
    { ...own, 'sections._id': id },
    { $set: { 'sections.$.title': title } },
    AFTER,
  );
  if (!course) throw await refusal(own, sectionNotFound());
  res.json(outlineView(course));
}

// Only an empty section, so one click can never delete videos. Its files go to the whole course.
export async function deleteSection(req, res) {
  const own = ownDraft(req);
  const id = sectionId(req);
  const isThis = { $eq: ['$$one.section', id] };
  const before = await Course.findOneAndUpdate(
    { ...own, 'sections._id': id, 'lessons.section': { $ne: id } },
    [
      {
        $set: {
          sections: { $filter: { input: '$sections', as: 'one', cond: { $ne: ['$$one._id', id] } } },
          resources: {
            $map: {
              input: { $ifNull: ['$resources', []] },
              as: 'one',
              in: { $mergeObjects: ['$$one', { section: { $cond: [isThis, null, '$$one.section'] } }] },
            },
          },
        },
      },
    ],
    { returnDocument: 'before', updatePipeline: true },
  );
  if (!before) {
    const exists = await Course.exists({ ...own, 'sections._id': id });
    throw await refusal(
      own,
      exists ? new HttpError(409, 'Move or remove the lessons of this section first') : sectionNotFound(),
    );
  }

  const movedResources = before.resources.filter(({ section }) => section?.equals(id)).length;
  before.sections.pull(id);
  res.json({ ...outlineView(before), movedResources });
}

// Saves the order of the sections and lessons, also when a lesson moves to another section.
export async function changeOutline(req, res) {
  const own = ownDraft(req);
  const { sections, lessons } = parseOutline(req.body);
  const toId = (value) => new mongoose.Types.ObjectId(value);
  const sectionIds = sections.map(toId);
  const places = lessons.map(({ id, section }) => ({ id: toId(id), section: toId(section) }));

  // The saved item with this id.
  const find = (list, id) => ({ $first: { $filter: { input: list, as: 'one', cond: { $eq: ['$$one._id', id] } } } });
  const hasExactly = (list, ids) => ({ $setEquals: [{ $ifNull: [`${list}._id`, []] }, ids] });

  const course = await Course.findOneAndUpdate(
    // Someone who sends an old list must not bring back or lose a lesson.
    { ...own, $expr: { $and: [hasExactly('$sections', sectionIds), hasExactly('$lessons', places.map(({ id }) => id))] } },
    [
      {
        $set: {
          sections: { $map: { input: sectionIds, as: 'id', in: find('$sections', '$$id') } },
          lessons: {
            $map: {
              input: places,
              as: 'place',
              in: { $mergeObjects: [find('$lessons', '$$place.id'), { section: '$$place.section' }] },
            },
          },
        },
      },
    ],
    { returnDocument: 'after', updatePipeline: true },
  );
  if (!course) {
    throw await refusal(own, new HttpError(409, 'The lessons were changed in another window. Please reload the page.'));
  }
  res.json(outlineView(course));
}

// Saves a new lesson without its video. The answer has its id for the upload.
export async function addLesson(req, res) {
  const own = ownDraft(req);
  const lesson = { _id: new mongoose.Types.ObjectId(), ...parseLesson(req.body) };
  const course = await Course.findOneAndUpdate(
    { ...own, 'sections._id': lesson.section, [`lessons.${maxLessons - 1}`]: { $exists: false } },
    { $push: { lessons: lesson } },
    AFTER,
  );
  if (!course) {
    const hasSection = await Course.exists({ ...own, 'sections._id': lesson.section });
    throw await refusal(
      own,
      hasSection ? new HttpError(409, `A course can have up to ${maxLessons} lessons`) : wrongSection(),
    );
  }
  res.status(201).json({ ...outlineView(course), lessonId: lesson._id });
}

export async function changeLesson(req, res) {
  const own = ownDraft(req);
  const id = lessonId(req);
  const before = await Course.findOne({ ...own, 'lessons._id': id });
  if (!before) throw await refusal(own, lessonNotFound());

  const details = parseLesson(req.body, before.lessons.id(id).availableFrom);
  const course = await Course.findOneAndUpdate(
    { ...own, 'lessons._id': id, 'sections._id': details.section },
    { $set: Object.fromEntries(Object.entries(details).map(([name, value]) => [`lessons.$[one].${name}`, value])) },
    { ...AFTER, arrayFilters: [{ 'one._id': id }] },
  );
  if (!course) {
    const exists = await Course.exists({ ...own, 'lessons._id': id });
    throw await refusal(own, exists ? wrongSection() : lessonNotFound());
  }
  res.json(outlineView(course));
}

// Also for a course that an admin has approved: it shows no new content, only who may watch it.
// Nothing else in the body is read. During a review the course stays as the admin sees it.
export async function changePreview(req, res) {
  const own = { ...ownCourse(req), status: { $ne: 'review' } };
  const id = lessonId(req);
  const course = await Course.findOneAndUpdate(
    { ...own, 'lessons._id': id },
    { $set: { 'lessons.$.freePreview': parsePreview(req.body) } },
    AFTER,
  );
  if (!course) throw await refusal(own, lessonNotFound());
  res.json(outlineView(course));
}

export async function deleteLesson(req, res) {
  const own = ownDraft(req);
  const id = lessonId(req);
  const course = await Course.findOneAndUpdate(
    { ...own, 'lessons._id': id },
    { $pull: { lessons: { _id: id } } },
    { returnDocument: 'before' },
  );
  if (!course) throw await refusal(own, lessonNotFound());

  const { file } = course.lessons.id(id);
  if (file) await privateStorage.discard(file);
  course.lessons.pull(id);
  res.json(outlineView(course));
}

// Adds the video of a lesson, or replaces it. The old video stays until the new one is complete.
export async function saveVideo(req, res) {
  const own = ownDraft(req);
  const id = lessonId(req);
  const { name, size } = readUploadHeaders(req, LESSON_RULES, 'Choose an MP4 video');

  const wanted = { ...own, 'lessons._id': id };
  // The videos of the other lessons and this one must fit together.
  const others = { $filter: { input: '$lessons', as: 'one', cond: { $ne: ['$$one._id', id] } } };
  const otherSizes = { $map: { input: others, as: 'one', in: '$$one.size' } };
  const withRoom = { ...wanted, $expr: { $lte: [{ $add: [{ $sum: otherSizes }, size] }, MAX_TOTAL] } };
  const noRoom = async () =>
    refusal(
      own,
      (await Course.exists(wanted))
        ? new HttpError(409, `The videos of a course can have up to ${maxTotalMegabytes} MB in total`)
        : lessonNotFound(),
    );
  // Before the video is read, so a refused one is not saved first.
  if (!(await Course.exists(withRoom))) throw await noRoom();

  let duration;
  let file;
  try {
    file = await privateStorage.receive(req, 'mp4', async (path) => {
      duration = await checkVideoFile(path);
    });
  } catch (error) {
    if (wasStopped(error)) return; // nobody waits for an answer
    throw error;
  }

  let before;
  try {
    const video = { file, name, size, duration, uploadedAt: new Date() };
    before = await Course.findOneAndUpdate(
      withRoom,
      { $set: Object.fromEntries(Object.entries(video).map(([key, value]) => [`lessons.$[one].${key}`, value])) },
      { returnDocument: 'before', runValidators: true, arrayFilters: [{ 'one._id': id }] },
    );
    if (!before) throw await noRoom();
  } catch (error) {
    await privateStorage.discard(file);
    throw error;
  }

  const old = before.lessons.id(id).file;
  if (old) await privateStorage.discard(old);
  const course = await Course.findOne(ownCourse(req));
  if (!course) throw notFound();
  res.json(outlineView(course));
}

// The instructor's own videos. It works while the course is in review too.
export async function playVideo(req, res) {
  const own = ownCourse(req);
  const course = await Course.findOne(own);
  if (!course) throw notFound();
  await sendVideo(res, course, lessonId(req));
}
