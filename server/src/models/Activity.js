import mongoose from 'mongoose';

const fixed = { type: String, required: true, immutable: true };

// One thing that a staff member did. It is only ever added: no route changes or deletes it.
// The name is a copy, so it stays when the account changes.
const activitySchema = new mongoose.Schema(
  {
    // null for the setup command.
    staff: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null, immutable: true },
    staffName: fixed,
    action: fixed,
    // What it was about, for example the title of a course.
    target: fixed,
    details: { type: String, default: '', immutable: true },
  },
  { timestamps: { updatedAt: false } },
);
activitySchema.index({ createdAt: -1, _id: -1 });

export default mongoose.model('Activity', activitySchema);
