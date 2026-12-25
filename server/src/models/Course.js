import mongoose from 'mongoose';
import { COURSE_STATUSES, LEVELS } from '../config/courses.js';

// A course starts as a draft. Everything after the level may be empty in a draft, and later steps
// add their own fields in the same way. services/courseReadiness.js says what must be filled in.
const courseSchema = new mongoose.Schema(
  {
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    level: { type: String, enum: LEVELS, required: true },
    description: { type: String, default: '' },
    outcomes: { type: [String], default: [] },
    // The name in public storage, or null when there is no picture.
    cover: { type: String, default: null },
    // Never taken from a form. Only the server changes it.
    status: { type: String, enum: COURSE_STATUSES, default: 'draft' },
  },
  { timestamps: true },
);

export default mongoose.model('Course', courseSchema);
