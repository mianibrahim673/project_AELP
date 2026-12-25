import mongoose from 'mongoose';

// A subject for courses. There is one level below the top: a category with a parent has no children.
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    // For web addresses. It stays the same when the name changes, so old links keep working.
    slug: { type: String, required: true, unique: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    description: { type: String, default: '' },
    visible: { type: Boolean, required: true },
  },
  { timestamps: true },
);

// Strength 2 compares without looking at capital letters: "Design" and "design" are the same name.
export const IGNORE_CASE = { locale: 'en', strength: 2 };
categorySchema.index({ name: 1 }, { unique: true, collation: IGNORE_CASE });

export default mongoose.model('Category', categorySchema);
