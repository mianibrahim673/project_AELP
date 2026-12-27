import mongoose from 'mongoose';
import { WEEKDAYS } from '../config/weekdays.js';
import { experienceSchema } from './experienceSchema.js';

const qualificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  institution: { type: String, required: true },
  year: { type: Number, required: true },
});

// Times such as "18:00" in Pakistan time, the same every week.
const hoursSchema = new mongoose.Schema(
  {
    day: { type: String, enum: WEEKDAYS, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
  },
  { _id: false },
);

// Only what belongs to the instructor role. Name and photo are on User, shared by every role.
// The page saves "About" and "Qualifications and skills" separately, so either part may still be
// empty here. What each form needs is checked in validators/profile.js.
const instructorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    headline: { type: String, default: '' },
    bio: { type: String, default: '' },
    language: { type: String, default: '' },
    website: { type: String, default: '' },
    // Set only by a review, never by the instructor. The review itself comes in a later story.
    verified: { type: Boolean, default: false },

    // The file that proves a qualification is in the Proof model.
    qualifications: { type: [qualificationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    skills: { type: [String], default: [] },
    // Each day at most once, from Monday to Sunday. A day without hours is not in it.
    hours: { type: [hoursSchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model('InstructorProfile', instructorProfileSchema);
