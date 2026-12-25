import mongoose from 'mongoose';
import { COURSE_STATUSES, LEVELS } from '../config/courses.js';

// A course starts as a draft. Later steps add their own fields here, such as the description and
// the price. Those must be optional, because a draft is saved before they are filled in.
const courseSchema = new mongoose.Schema(
  {
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    level: { type: String, enum: LEVELS, required: true },
    // Never taken from a form. Only the server changes it.
    status: { type: String, enum: COURSE_STATUSES, default: 'draft' },
  },
  { timestamps: true },
);

export default mongoose.model('Course', courseSchema);
