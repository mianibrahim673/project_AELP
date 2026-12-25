import mongoose from 'mongoose';

// Only what belongs to the instructor role. Name and photo are on User, shared by every role.
const instructorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    headline: { type: String, required: true },
    bio: { type: String, required: true },
    language: { type: String, required: true },
    website: { type: String, default: '' },
    // Set only by a review, never by the instructor. The review itself comes in a later story.
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model('InstructorProfile', instructorProfileSchema);
