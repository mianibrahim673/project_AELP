import mongoose from 'mongoose';

// A code sent by email. Only its hash is stored.
export const emailCodeSchema = new mongoose.Schema(
  {
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    sentAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  { _id: false },
);
