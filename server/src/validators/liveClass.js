import { LIVE_CLASS_RULES, QUESTION_RULES } from '../config/liveClasses.js';
import { isDay, isTime, momentInPakistan } from '../utils/day.js';
import { text } from '../utils/text.js';
import { isId, lengthProblem, refuseProblems } from './fields.js';
import { parseRequestId } from './wallet.js';

const MAX_AHEAD = LIVE_CLASS_RULES.maxDaysAhead * 24 * 60 * 60 * 1000;
const MAX_LINK = 500;

// Only https, so a link can never run code in the browser of a student.
function linkProblem(link) {
  const url = URL.canParse(link) ? new URL(link) : null;
  if (!url || url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) {
    return 'Paste the full link of the meeting. It starts with https://';
  }
  return link.length > MAX_LINK ? `Use a link of up to ${MAX_LINK} characters` : null;
}

function startProblems(day, time) {
  if (!isDay(day)) return { date: 'Choose a date' };
  if (!isTime(time)) return { time: 'Choose a time' };
  const wait = momentInPakistan(day, time) - Date.now();
  if (wait <= 0) return { time: 'Choose a time in the future' };
  return { date: wait > MAX_AHEAD ? 'Choose a date within one year' : null };
}

// Returns the known fields, with the start and end as exact moments.
export function parseLiveClass(body) {
  const title = text(body?.title).replace(/\s+/g, ' ');
  const day = text(body?.date);
  const time = text(body?.time);
  const meetingUrl = text(body?.meetingUrl);
  const minutes = body?.minutes;

  refuseProblems({
    title: lengthProblem(title, 3, 100),
    ...startProblems(day, time),
    minutes: LIVE_CLASS_RULES.minutes.includes(minutes) ? null : 'Choose how long the class is',
    meetingUrl: linkProblem(meetingUrl),
  });

  const startsAt = momentInPakistan(day, time);
  return { title, startsAt, endsAt: new Date(startsAt.getTime() + minutes * 60 * 1000), meetingUrl };
}

export function parseQuestion(body) {
  const question = text(body?.text);
  refuseProblems({ text: lengthProblem(question, QUESTION_RULES.minLength, QUESTION_RULES.maxLength) });
  return { text: question, requestId: parseRequestId(body) };
}

// Returns null for everyone in the course. The controller checks that the group is in the course.
export function parseLiveClassGroup(body) {
  const group = text(body?.group);
  refuseProblems({ group: !group || isId(group) ? null : 'Choose a group from the list' });
  return group || null;
}

// The course is chosen once. The controller checks that it belongs to the user.
export function parseLiveClassCourse(body) {
  const course = text(body?.course);
  refuseProblems({ course: isId(course) ? null : 'Choose a course' });
  return course;
}
