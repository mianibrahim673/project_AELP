import mongoose from 'mongoose';
import { COURSE_STATUSES, LEVELS, RESOURCE_RULES } from '../config/courses.js';

// A file for the students. The files are part of the course, so one change of the course can check
// its status and its limits at the same moment.
const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  // The user's own name for the file. Only for display and for the download.
  name: { type: String, required: true },
  // The name in private storage. It is never sent to the website.
  file: { type: String, required: true },
  type: { type: String, enum: RESOURCE_RULES.types, required: true },
  // In bytes.
  size: { type: Number, required: true },
  // null: the whole course. AELP-57 adds sections, and then this can be the id of one.
  section: { type: mongoose.Schema.Types.ObjectId, default: null },
  // The instructor's choice. Nothing uses it before students can open a course.
  allowDownload: { type: Boolean, default: true },
});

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
    resources: { type: [resourceSchema], default: [] },
    // Whole rupees. null: not chosen yet. 0: free.
    price: { type: Number, default: null },
    // A day in Pakistan such as "2026-12-31", or null for right after the review. See utils/day.js.
    publishOn: { type: String, default: null },
    // Never taken from a form. Only the server changes it.
    status: { type: String, enum: COURSE_STATUSES, default: 'draft' },
  },
  { timestamps: true },
);

export default mongoose.model('Course', courseSchema);
