import mongoose from 'mongoose';
import { STAFF_ROLES, STAFF_STATUSES } from '../config/staff.js';
import { emailCodeSchema } from './emailCodeSchema.js';

// The one-time link to set a password. Only the hash of its secret part is stored.
const linkSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    sentAt: { type: Date, required: true },
  },
  { _id: false },
);

// Someone who works on the platform. This is not a User: it cannot buy, learn or teach, and nobody can
// sign up for it.
const staffSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: STAFF_ROLES, required: true },
    status: { type: String, enum: STAFF_STATUSES, default: 'invited' },
    // select: false keeps secrets out of query results unless they are asked for by name.
    passwordHash: { type: String, select: false },
    link: { type: linkSchema },
    loginCode: { type: emailCodeSchema, select: false },
    // Wrong passwords in a row, and until when they count.
    failedLogins: { type: Number, default: 0 },
    failedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    // Raised to end all running sessions.
    sessionVersion: { type: Number, default: 0 },
    // Raised for every active Super admin when one of them changes. See changeStaff in services/staff.js.
    guard: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model('Staff', staffSchema);
