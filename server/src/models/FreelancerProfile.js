import mongoose from 'mongoose';
import { experienceSchema } from './experienceSchema.js';

// Only what belongs to the freelancer role. Name and photo are on User, shared by every role.
// The page saves "About" and the skills with the experience separately, so either part may still be
// empty here. What each form needs is checked in validators/profile.js.
const freelancerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    title: { type: String, default: '' },
    overview: { type: String, default: '' },
    // Whole rupees. A number, so clients can later search by price.
    hourlyRate: { type: Number, default: null },
    availability: { type: String, default: '' },
    city: { type: String, default: '' },
    language: { type: String, default: '' },

    // The projects are in the PortfolioItem model.
    skills: { type: [String], default: [] },
    experience: { type: [experienceSchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model('FreelancerProfile', freelancerProfileSchema);
