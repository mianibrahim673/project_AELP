import mongoose from 'mongoose';

const qualificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  institution: { type: String, required: true },
  year: { type: Number, required: true },
});

const experienceSchema = new mongoose.Schema({
  role: { type: String, required: true },
  startYear: { type: Number, required: true },
  // null means until today.
  endYear: { type: Number, default: null },
});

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
  },
  { timestamps: true },
);

export default mongoose.model('InstructorProfile', instructorProfileSchema);
