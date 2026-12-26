import mongoose from 'mongoose';

const rupees = { type: Number, required: true, min: 0, validate: Number.isInteger };

// One course that a student has paid for with demo money. It keeps the price and the fee of that
// moment, so a later change of the price never changes an old receipt.
const paymentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    courseTitle: { type: String, required: true },
    price: rupees,
    // The platform's part of the price. The rest is for the instructor.
    fee: rupees,
  },
  { timestamps: { updatedAt: false } },
);

// A student pays for a course once.
paymentSchema.index({ student: 1, course: 1 }, { unique: true });

export default mongoose.model('Payment', paymentSchema);
