import mongoose from 'mongoose';

// A part of the students of one course, for example "Evening". Who is in it is saved in the
// enrollment of each student, so nobody can be in two groups of the same course.
const groupSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    name: { type: String, required: true },
    // The name in small letters, so "Evening" and "evening" cannot both exist.
    key: { type: String, required: true },
  },
  { timestamps: true },
);

groupSchema.index({ course: 1, key: 1 }, { unique: true });

export default mongoose.model('Group', groupSchema);
