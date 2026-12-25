import mongoose from 'mongoose';

// The private file for one qualification. It is separate from the profile, so saving the list of
// qualifications can never overwrite a file that was uploaded at the same moment.
const proofSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    qualification: { type: mongoose.Schema.Types.ObjectId, required: true },
    // The name in private storage. It is never sent to the website.
    file: { type: String, required: true },
    type: { type: String, enum: ['pdf', 'jpg'], required: true },
  },
  { timestamps: true },
);

// One file for each qualification.
proofSchema.index({ user: 1, qualification: 1 }, { unique: true });

export default mongoose.model('Proof', proofSchema);
