import { text } from './text.js';

// The same limits are in web/src/lib/tags.js.
export const MAX_TAGS = 10;
const MIN_LENGTH = 2;
const MAX_LENGTH = 40;

// Reads a list of short texts such as skills. Returns { tags, problem }, where problem is null
// when the list is fine. Capital letters do not make a tag different: "React" equals "react".
export function readTags(value = []) {
  if (!Array.isArray(value)) return { tags: [], problem: 'Send a list of skills' };
  if (value.length > MAX_TAGS) return { tags: [], problem: `Add up to ${MAX_TAGS} skills` };

  const tags = value.map((tag) => text(tag).replace(/\s+/g, ' '));
  if (tags.some((tag) => tag.length < MIN_LENGTH || tag.length > MAX_LENGTH)) {
    return { tags, problem: `Use ${MIN_LENGTH} to ${MAX_LENGTH} characters for each skill` };
  }
  if (new Set(tags.map((tag) => tag.toLowerCase())).size < tags.length) {
    return { tags, problem: 'Add each skill only once' };
  }
  return { tags, problem: null };
}
