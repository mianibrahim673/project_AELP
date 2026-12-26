import { text } from '../utils/text.js';

const MAX_TEXT = 100;
const MAX_PAGE = 1000;

// The search in the address. A wrong value counts as not given, so an old link still opens.
export function parseCatalog(query) {
  const page = Number(text(query.page));
  return {
    text: text(query.q).slice(0, MAX_TEXT),
    page: Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1,
  };
}
