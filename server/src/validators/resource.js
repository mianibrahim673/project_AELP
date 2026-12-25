import { text } from '../utils/text.js';
import { isId, lengthProblem, refuseProblems } from './fields.js';

export function parseResource(body) {
  const title = text(body?.title).replace(/\s+/g, ' ');
  // null: the whole course. The controller checks that the section is in this course.
  const section = body?.section;
  refuseProblems({
    title: lengthProblem(title, 1, 100),
    section: section === null || isId(section) ? null : 'Choose where the file belongs',
    allowDownload: typeof body?.allowDownload === 'boolean' ? null : 'Choose yes or no',
  });
  return { title, section, allowDownload: body.allowDownload };
}
