import mongoose from 'mongoose';
import { TASK_KINDS } from '../config/tasks.js';

const criterionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    marks: { type: Number, required: true, min: 1, validate: Number.isInteger },
  },
  { _id: false },
);

// An assignment or a project of one course. Students read it. They cannot hand in their work here yet.
const taskSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    kind: { type: String, enum: TASK_KINDS, default: 'assignment' },
    title: { type: String, required: true },
    instructions: { type: String, required: true },
    // The last day in Pakistan, such as "2026-12-31". See utils/day.js.
    dueOn: { type: String, required: true },
    // The total. For a project it is the sum of the criteria.
    marks: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // Only for a project.
    criteria: { type: [criterionSchema], default: [] },
    passMarks: { type: Number, default: null },
    // Whether students see it now.
    isOpen: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model('Task', taskSchema);
