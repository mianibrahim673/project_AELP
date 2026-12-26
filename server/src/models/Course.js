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
  // The id of a section, or null for the whole course.
  section: { type: mongoose.Schema.Types.ObjectId, default: null },
  // The instructor's choice. Nothing uses it before students can open a course.
  allowDownload: { type: Boolean, default: true },
});

const sectionSchema = new mongoose.Schema({ title: { type: String, required: true } });

// A video lesson. The order in the course is the order in the list. It is saved before its video is
// uploaded, so a failed upload does not lose the title.
const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  section: { type: mongoose.Schema.Types.ObjectId, required: true },
  // A day in Pakistan, or null for as soon as the course is published. See utils/day.js.
  availableFrom: { type: String, default: null },
  // The instructor's choice: everyone may watch this lesson, also without enrolling.
  freePreview: { type: Boolean, default: false },
  // The name in private storage, or null while there is no video. It is never sent to the website.
  file: { type: String, default: null },
  // The user's own name for the video. Only for display.
  name: { type: String, default: null },
  // In bytes.
  size: { type: Number, default: 0 },
  // In seconds, or null when the video does not say it.
  duration: { type: Number, default: null },
  uploadedAt: { type: Date, default: null },
});

// New course information for a published course. Students keep seeing the old one until an admin has
// checked it. Its id says exactly which version was checked.
const pendingEditSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  level: { type: String, enum: LEVELS, required: true },
  outcomes: { type: [String], required: true },
  sentAt: { type: Date, default: Date.now },
  // Why an admin refused it, or null while it waits.
  refusal: { type: String, default: null },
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
    sections: { type: [sectionSchema], default: [] },
    // In one list and not inside the sections, so moving a lesson never copies it.
    lessons: { type: [lessonSchema], default: [] },
    resources: { type: [resourceSchema], default: [] },
    // Whole rupees. null: not chosen yet. 0: free.
    price: { type: Number, default: null },
    // A day in Pakistan such as "2026-12-31", or null for right after the review. See utils/day.js.
    publishOn: { type: String, default: null },
    // The average of the reviews from 1 to 5, or null while there are none. Nothing sets it yet,
    // because reviews do not exist yet. It must never be made up.
    rating: { type: Number, min: 1, max: 5, default: null },
    // Never taken from a form. Only the server changes it.
    status: { type: String, enum: COURSE_STATUSES, default: 'draft' },
    // When it was sent for review the last time.
    submittedAt: { type: Date, default: null },
    // Why an admin sent the course back, or null.
    refusal: { type: String, default: null },
    pendingEdit: { type: pendingEditSchema, default: null },
  },
  { timestamps: true },
);

export default mongoose.model('Course', courseSchema);
