import Category from '../models/Category.js';
import User from '../models/User.js';
import { visibleCourses } from './courseVisibility.js';

const MAX_WORDS = 8;

// Makes every sign ordinary text, so "C++" finds C++ and nobody can send a slow pattern.
const escaped = (word) => word.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');

// The categories whose name has the word, and their subcategories. Hidden names never match.
async function categoriesWith(name) {
  const found = await Category.distinct('_id', { name, visible: true });
  const children = await Category.distinct('_id', { parent: { $in: found }, visible: true });
  return [...found, ...children];
}

// One word must be in the title, in what the course teaches, in its category or in the name of
// its instructor.
async function matches(word) {
  const name = new RegExp(escaped(word), 'i');
  const [categories, instructors] = await Promise.all([
    categoriesWith(name),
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

// The search for the visible courses that have every word of the text, in any order.
export async function searchCourses(text) {
  const words = [...new Set(text.toLowerCase().split(/\s+/).filter(Boolean))].slice(0, MAX_WORDS);
  return { $and: [visibleCourses(), ...(await Promise.all(words.map(matches)))] };
}
