import mongoose from 'mongoose';

// One finished work that a freelancer shows to clients. It is not called Project, because that is
// the name for the paid work that clients post.
const portfolioItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    link: { type: String, default: '' },
    skills: { type: [String], default: [] },
    // The name in public storage, or null when there is no picture.
    cover: { type: String, default: null },
  },
  { timestamps: true },
);

export default mongoose.model('PortfolioItem', portfolioItemSchema);
