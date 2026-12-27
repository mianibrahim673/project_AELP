import mongoose from 'mongoose';

// An assignment of one course. Students read it. They cannot hand in their work here yet.
const taskSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true },
    instructions: { type: String, required: true },
    // The last day in Pakistan, such as "2026-12-31". See utils/day.js.
    dueOn: { type: String, required: true },
    marks: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // Whether students see it now.
    isOpen: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model('Task', taskSchema);
