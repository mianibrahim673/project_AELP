import mongoose from 'mongoose';
import { TRANSACTION_TYPES } from '../config/wallet.js';

// One line in the history of a wallet. It is never changed or deleted.
const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    title: { type: String, required: true },
    // Whole rupees. More than 0: money came in. Less than 0: money went out.
    amount: { type: Number, required: true, validate: (amount) => Number.isInteger(amount) && amount !== 0 },
    // The course that was bought or paid back. Its receipt has the details.
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    // A random text from the page that sent the request. The same request a second time has the same one.
    // For a course, services/purchase.js and services/refund.js make it.
    requestId: { type: String, required: true },
  },
  { timestamps: { updatedAt: false } },
);

transactionSchema.index({ user: 1, createdAt: -1, _id: -1 });
// Stops a double click from moving the money twice.
transactionSchema.index({ user: 1, requestId: 1 }, { unique: true });

export default mongoose.model('Transaction', transactionSchema);
