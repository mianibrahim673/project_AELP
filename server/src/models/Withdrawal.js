import mongoose from 'mongoose';
import { WITHDRAWAL_METHODS } from '../config/withdrawals.js';

// Demo money that an instructor has taken out. It is never changed or deleted.
const withdrawalSchema = new mongoose.Schema(
  {
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Whole rupees.
    amount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    method: { type: String, enum: WITHDRAWAL_METHODS, required: true },
    // Only the last digits. The website never asks for a full account number.
    lastDigits: { type: String, required: true, match: /^\d{4}$/ },
    // Pending until this moment, completed after it. Nothing has to run at that moment.
    completedAt: { type: Date, required: true },
    // A random text from the page. The same request a second time has the same one.
    requestId: { type: String, required: true },
  },
  { timestamps: { updatedAt: false } },
);

withdrawalSchema.index({ instructor: 1, createdAt: -1, _id: -1 });
withdrawalSchema.index({ instructor: 1, requestId: 1 }, { unique: true });

export default mongoose.model('Withdrawal', withdrawalSchema);
