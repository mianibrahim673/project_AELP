import mongoose from 'mongoose';
import { ACCOUNT_ROLES } from '../config/roles.js';
import { emailCodeSchema } from './emailCodeSchema.js';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    // File name of the photo. One photo for every role.
    photo: { type: String },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps secrets out of query results unless they are asked for by name.
    passwordHash: { type: String, required: true, select: false },
    // An array, because one account can hold several profiles.
    roles: { type: [{ type: String, enum: ACCOUNT_ROLES }], required: true },
    mainInterest: { type: String, trim: true },
    termsAcceptedAt: { type: Date, required: true },
    emailVerified: { type: Boolean, default: false },
    verification: { type: emailCodeSchema, select: false },
    passwordReset: { type: emailCodeSchema, select: false },
    // Raised by a password reset. Sessions started with an older number stop working.
    sessionVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model('User', userSchema);
