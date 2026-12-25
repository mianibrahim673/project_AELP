import { text } from '../utils/text.js';
import { lengthProblem, optionalProblem, refuseProblems } from './fields.js';

const isId = (value) => /^[a-f\d]{24}$/i.test(value);

// Returns only the known fields. The slug and the number of courses never come from the form.
export function parseCategory(body) {
  const name = text(body?.name).replace(/\s+/g, ' ');
  const description = text(body?.description);
  const parent = text(body?.parent);
  const visible = body?.visible;

  refuseProblems({
    name: lengthProblem(name, 2, 60) ?? (/[\p{L}\p{N}]/u.test(name) ? null : 'Use letters or numbers'),
    description: optionalProblem(description, 2, 300),
    parent: !parent || isId(parent) ? null : 'Choose a category from the list',
    visible: typeof visible === 'boolean' ? null : 'Choose whether students see it',
  });

  return { name, description, parent: parent || null, visible };
}
