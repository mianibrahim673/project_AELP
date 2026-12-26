import mongoose from 'mongoose';

// One course that one student saved for later. createdAt says when.
const wishlistItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  },
  { timestamps: { updatedAt: false } },
);

// Every course at most once for each student, also after a double click.
wishlistItemSchema.index({ user: 1, course: 1 }, { unique: true });

export default mongoose.model('WishlistItem', wishlistItemSchema);
