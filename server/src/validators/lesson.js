import { LESSON_RULES } from '../config/courses.js';
import { HttpError } from '../utils/httpError.js';
import { text } from '../utils/text.js';
import { dayProblem, isId, lengthProblem, refuseProblems } from './fields.js';

const previewProblem = (body) => (typeof body?.freePreview === 'boolean' ? null : 'Choose yes or no');

export function parsePreview(body) {
  refuseProblems({ freePreview: previewProblem(body) });
  return body.freePreview;
}

const DAY = 24 * 60 * 60;

// A place inside a video, in whole seconds.
export function parseSecond(body) {
  const second = body?.second;
  if (!Number.isInteger(second) || second < 0 || second > DAY) throw new HttpError(400, 'Send the second of the video');
  return second;
}

const readTitle = (body) => text(body?.title).replace(/\s+/g, ' ');

export function parseSection(body) {
  const title = readTitle(body);
  refuseProblems({ title: lengthProblem(title, 1, 100) });
  return { title };
}

// savedDay: the day that the lesson has already.
// The controller checks that the section is in this course.
export function parseLesson(body, savedDay) {
  const title = readTitle(body);
  const section = text(body?.section);
  const availableFrom = text(body?.availableFrom);
  refuseProblems({
    title: lengthProblem(title, 1, 100),
    section: isId(section) ? null : 'Choose a section',
    availableFrom: dayProblem(availableFrom, savedDay),
    freePreview: previewProblem(body),
  });
  return { title, section, availableFrom: availableFrom || null, freePreview: body.freePreview };
}

// Reads the order of everything: [{ id, lessons: [id] }]. Returns { sections: [id],
// lessons: [{ id, section }] } in the new order.
export function parseOutline(body) {
  const wrong = new HttpError(400, 'Send every section with its lessons');
  const list = body?.sections;
  if (!Array.isArray(list) || list.length > LESSON_RULES.maxSections) throw wrong;

  const sections = list.map((section) => section?.id);
  const lessons = list.flatMap((section) =>
    Array.isArray(section?.lessons) ? section.lessons.map((id) => ({ id, section: section.id })) : [{ id: null }],
  );
  const ids = [...sections, ...lessons.map(({ id }) => id)];
  const isFine = ids.every((id) => typeof id === 'string' && isId(id)) && new Set(ids).size === ids.length;
  if (!isFine || lessons.length > LESSON_RULES.maxLessons) throw wrong;
  return { sections, lessons };
}
