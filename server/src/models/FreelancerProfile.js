import mongoose from 'mongoose';

// Only what belongs to the freelancer role. Name and photo are on User, shared by every role.
// What the form needs is checked in validators/profile.js.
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
  },
  { timestamps: true },
);

export default mongoose.model('FreelancerProfile', freelancerProfileSchema);
