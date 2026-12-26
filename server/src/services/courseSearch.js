import Category from '../models/Category.js';
import User from '../models/User.js';
import { visibleCourses } from './courseVisibility.js';

const MAX_WORDS = 8;

// Makes every sign ordinary text, so "C++" finds C++ and nobody can send a slow pattern.
const escaped = (word) => word.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');

// The categories of this search, and their subcategories. Hidden ones are never found.
async function categoriesWith(search) {
  const found = await Category.distinct('_id', { ...search, visible: true });
  const children = await Category.distinct('_id', { parent: { $in: found }, visible: true });
  return [...found, ...children];
}

// One word must be in the title, in what the course teaches, in its category or in the name of
// its instructor.
async function matches(word) {
  const name = new RegExp(escaped(word), 'i');
  const [categories, instructors] = await Promise.all([
    categoriesWith({ name }),
    User.distinct('_id', { roles: 'instructor', fullName: name }),
  ]);
  return {
    $or: [
      { title: name },
      { outcomes: name },
      { category: { $in: categories } },
      { instructor: { $in: instructors } },
    ],
  };
}

// The search for the visible courses that have every word of the text, in any order, and that pass
// every filter. See validators/catalog.js for the filters.
export async function searchCourses({ text, category, level, price, rating }) {
  const words = [...new Set(text.toLowerCase().split(/\s+/).filter(Boolean))].slice(0, MAX_WORDS);
  const all = [visibleCourses(), ...(await Promise.all(words.map(matches)))];
  // A category that is not there any more finds nothing.
  if (category) all.push({ category: { $in: await categoriesWith({ slug: category }) } });
  if (level) all.push({ level });
  if (price) all.push({ price });
  if (rating) all.push({ rating });
  return { $and: all };
}
