// The same limits are in server/src/utils/tags.js.
export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 40;

export const cleanTag = (value) => value.trim().replace(/\s+/g, ' ');

export const hasTag = (tags, tag) => tags.some((other) => other.toLowerCase() === tag.toLowerCase());

// Why this tag cannot be added to the list, or null when it can.
export function tagProblem(tags, tag) {
  if (tag.length < 2 || tag.length > MAX_TAG_LENGTH) return `Use 2 to ${MAX_TAG_LENGTH} characters`;
  if (hasTag(tags, tag)) return `${tag} is already in the list`;
  if (tags.length >= MAX_TAGS) return `Add up to ${MAX_TAGS} skills`;
  return null;
}
