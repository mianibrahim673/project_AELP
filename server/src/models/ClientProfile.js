import mongoose from 'mongoose';

// Only what belongs to the client role. Name, photo and email are on User, shared by every role.
const clientProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    // Empty for a client who is one person and not a company.
    companyName: { type: String, default: '' },
    industry: { type: String, required: true },
    location: { type: String, required: true },
    about: { type: String, required: true },
  },
  { timestamps: true },
);

export default mongoose.model('ClientProfile', clientProfileSchema);
