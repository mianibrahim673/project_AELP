import mongoose from 'mongoose';

// A class that an instructor teaches at a fixed time. The video call itself is on another service,
// such as Google Meet or Zoom. Here is only its link.
const liveClassSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    // Exact moments, not texts. Forms and pages show them in Pakistan time.
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    meetingUrl: { type: String, required: true },
  },
  { timestamps: true },
);

// Also stops a double click from saving the same class twice.
liveClassSchema.index({ instructor: 1, startsAt: 1 }, { unique: true });

export default mongoose.model('LiveClass', liveClassSchema);
