import mongoose from 'mongoose';
import Category, { IGNORE_CASE } from '../models/Category.js';
import { logged } from '../services/activity.js';
import { countCoursesByCategory } from '../services/courseCount.js';
import { HttpError } from '../utils/httpError.js';
import { freeSlug, slugify } from '../utils/slug.js';
import { parseCategory } from '../validators/category.js';

const notFound = () => new HttpError(404, 'Category not found');
const refuseField = (status, field, message) => new HttpError(status, 'Please check the form', { [field]: message });

const byName = (filter) => Category.find(filter).collation(IGNORE_CASE).sort({ name: 1 });

const publicView = ({ id, name, slug, description, parent }) => ({
  id,
  name,
  slug,
  description,
  parent: parent?.toString() ?? null,
});
const adminView = (category, courses) => ({
  ...publicView(category),
  visible: category.visible,
  courses: courses.get(category.id) ?? 0,
});

function readId(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
  return req.params.id;
}

// For everyone. A hidden category hides its children too.
export async function listVisibleCategories(req, res) {
  const categories = (await byName({ visible: true })).map(publicView);
  const ids = new Set(categories.map(({ id }) => id));
  res.json({ categories: categories.filter(({ parent }) => !parent || ids.has(parent)) });
}

export async function listCategories(req, res) {
  const [categories, courses] = await Promise.all([byName({}), countCoursesByCategory()]);
  res.json({ categories: categories.map((category) => adminView(category, courses)) });
}

// Keeps the tree at one level below the top. id: the category that gets the parent, if it exists.
async function checkParent(parentId, id) {
  if (!parentId) return;
  if (parentId === id) throw refuseField(400, 'parent', 'A category cannot be its own parent');

  const parent = await Category.findById(parentId);
  if (!parent) throw refuseField(400, 'parent', 'This category no longer exists');
  if (parent.parent) throw refuseField(400, 'parent', 'Choose a category that has no parent itself');
  if (id && (await Category.exists({ parent: id }))) {
    throw refuseField(400, 'parent', 'This category has its own subcategories, so it cannot get a parent');
  }
}

// The database refuses a second category with the same name, also when two are saved at once.
function explainDuplicate(error) {
  if (error.code !== 11000) return error;
  return error.keyPattern?.name
    ? refuseField(409, 'name', 'There is already a category with this name')
    : new HttpError(409, 'Another category was saved at the same moment. Please try again.');
}

export async function addCategory(req, res) {
  const details = parseCategory(req.body);
  await checkParent(details.parent);

  // "C++" and "C#" both become "c", so the second one gets a number.
  const slug = slugify(details.name, 'category');
  const taken = await Category.distinct('slug', { slug: new RegExp(`^${slug}(-\\d+)?$`) });
  try {
    const category = await logged(req.staff, 'Added a category', async (session) => {
      const [result] = await Category.create([{ ...details, slug: freeSlug(slug, taken) }], { session });
      return { result, target: result.name };
    });
    res.status(201).json({ category: adminView(category, new Map()) });
  } catch (error) {
    throw explainDuplicate(error);
  }
}

export async function changeCategory(req, res) {
  const id = readId(req);
  const details = parseCategory(req.body);
  if (!(await Category.exists({ _id: id }))) throw notFound();
  await checkParent(details.parent, id);

  let category;
  try {
    category = await logged(req.staff, 'Changed a category', async (session) => {
      const before = await Category.findById(id).session(session);
      const result = await Category.findByIdAndUpdate(
        id,
        { $set: details },
        { session, returnDocument: 'after', runValidators: true },
      );
      if (!result) throw notFound();
      const notes = [
        before.name !== result.name && `Was ${before.name}`,
        before.visible !== result.visible && (result.visible ? 'Now visible' : 'Now hidden'),
      ];
      return { result, target: result.name, details: notes.filter(Boolean).join('. ') };
    });
  } catch (error) {
    throw explainDuplicate(error);
  }
  res.json({ category: adminView(category, await countCoursesByCategory()) });
}

export async function deleteCategory(req, res) {
  const id = readId(req);
  if (await Category.exists({ parent: id })) {
    throw new HttpError(409, 'Delete or move its subcategories first');
  }
  if ((await countCoursesByCategory()).get(id)) {
    throw new HttpError(409, 'This category has courses. You can hide it instead.');
  }
  await logged(req.staff, 'Deleted a category', async (session) => {
    const category = await Category.findByIdAndDelete(id, { session });
    if (!category) throw notFound();
    return { target: category.name };
  });
  res.json({ deleted: true });
}
