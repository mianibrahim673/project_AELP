import mongoose from 'mongoose';

// Only what belongs to the student role. Name, photo and email are on User, shared by every role.
// Everything here may be empty, so a student can fill the profile step by step.
const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    city: { type: String, default: '' },
    education: { type: String, default: '' },
    about: { type: String, default: '' },
    // Skills for skill exchange.
    teaches: { type: [String], default: [] },
    learns: { type: [String], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model('StudentProfile', studentProfileSchema);
