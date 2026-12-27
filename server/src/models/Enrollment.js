import mongoose from 'mongoose';

// One student in one course. createdAt says when. It stays when the instructor unpublishes the course.
const enrollmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    // The group of the student inside the course, or null, and since when. See Group.js.
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
    groupedAt: { type: Date, default: null },
    // The ids of the lessons that the student has finished.
    done: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    // The lesson that was opened last, and when. "My learning" shows the last opened course first.
    lastLesson: { type: mongoose.Schema.Types.ObjectId, default: null },
    openedAt: { type: Date, default: Date.now },
    // Where the student stopped inside the videos: { [id of the lesson]: second }.
    positions: { type: Map, of: Number, default: {} },
  },
  { timestamps: { updatedAt: false } },
);

// Every student at most once in each course, also after a double click or in two tabs.
enrollmentSchema.index({ user: 1, course: 1 }, { unique: true });

export default mongoose.model('Enrollment', enrollmentSchema);
