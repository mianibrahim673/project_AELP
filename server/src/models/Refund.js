import mongoose from 'mongoose';
import { REFUND_REASONS } from '../config/refunds.js';

const rupees = { type: Number, required: true, min: 0, validate: Number.isInteger };

// A student wants the money for one course back. It keeps a copy of the payment, because the payment
// itself is removed when an admin approves: then it does not count as earned any more.
const refundSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true },
    courseTitle: { type: String, required: true },
    price: rupees,
    fee: rupees,
    paidAt: { type: Date, required: true },
    reason: { type: String, enum: REFUND_REASONS, required: true },
    details: { type: String, default: '' },
    // How far the student was when they asked.
    lessonsDone: { type: Number, required: true },
    lessonsTotal: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'approved', 'refused'], default: 'pending' },
    // Why an admin refused it, or null.
    answer: { type: String, default: null },
    // The staff member and a copy of the name. Decisions from before staff accounts have no name here, and
    // decidedBy is then a user.
    decidedBy: { type: mongoose.Schema.Types.ObjectId, default: null },
    decidedByName: { type: String, default: null },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: { updatedAt: false } },
);

// A student can ask once for each course, also after a double click.
refundSchema.index({ student: 1, course: 1 }, { unique: true });
refundSchema.index({ instructor: 1, status: 1 });
refundSchema.index({ status: 1, createdAt: 1 });

export default mongoose.model('Refund', refundSchema);
