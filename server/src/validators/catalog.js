import { LEVELS } from '../config/courses.js';
import { text } from '../utils/text.js';

const MAX_TEXT = 100;
const MAX_PAGE = 1000;

// "free", "paid", or the highest price in rupees such as "2500".
function parsePrice(value) {
  if (value === 'free') return { $lte: 0 };
  if (value === 'paid') return { $gt: 0 };
  return /^\d{1,6}$/.test(value) ? { $lte: Number(value) } : null;
}

// The search and the filters in the address. A wrong value counts as not given, so an old link still opens.
export function parseCatalog(query) {
  const page = Number(text(query.page));
  const level = text(query.level);
  const rating = text(query.rating);
  return {
    text: text(query.q).slice(0, MAX_TEXT),
    // The slug of a category.
    category: text(query.category).slice(0, MAX_TEXT),
    level: LEVELS.includes(level) ? level : null,
    price: parsePrice(text(query.price)),
    // At least this many stars.
    rating: /^[1-5]$/.test(rating) ? { $gte: Number(rating) } : null,
    page: Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1,
  };
}
