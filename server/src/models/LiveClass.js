import mongoose from 'mongoose';

// A class that an instructor teaches at a fixed time. The video call itself is on another service,
// such as Google Meet or Zoom. Here is only its link.
const recordingSchema = new mongoose.Schema(
  {
    // The name in the private folder. The website never gets it.
    file: { type: String, required: true },
    name: { type: String, required: true },
    size: { type: Number, required: true },
    // In seconds, or null when the file does not say it.
    duration: { type: Number, default: null },
    uploadedAt: { type: Date, required: true },
    // Whether the enrolled students may watch it.
    shared: { type: Boolean, default: false },
  },
  { _id: false },
);

const liveClassSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // null: for everyone in the course.
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
    title: { type: String, required: true },
    // Exact moments, not texts. Forms and pages show them in Pakistan time.
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    meetingUrl: { type: String, required: true },
    // The video that the instructor uploaded after the class, or null.
    recording: { type: recordingSchema, default: null },
  },
  { timestamps: true },
);

// Also stops a double click from saving the same class twice.
liveClassSchema.index({ instructor: 1, startsAt: 1 }, { unique: true });

export default mongoose.model('LiveClass', liveClassSchema);
