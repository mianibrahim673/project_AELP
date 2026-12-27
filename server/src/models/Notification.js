import mongoose from 'mongoose';

const DAYS_KEPT = 90;

// A reminder for one student that a live class starts soon. The title comes from the class itself, so
// it is always the current one.
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    liveClass: { type: mongoose.Schema.Types.ObjectId, ref: 'LiveClass', required: true },
    // The start that the reminder is about. It is out of date when the class has another one now.
    startsAt: { type: Date, required: true },
    readAt: { type: Date, default: null },
    // When a server took over the email. It does so before it sends, so no other server sends it too.
    emailTakenAt: { type: Date, default: null },
  },
  { timestamps: { updatedAt: false } },
);

// One reminder for each student and start, also with two servers or after a restart.
notificationSchema.index({ user: 1, liveClass: 1, startsAt: 1 }, { unique: true });
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ emailTakenAt: 1, startsAt: 1 });
// The database deletes old ones by itself.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: DAYS_KEPT * 24 * 60 * 60 });

export default mongoose.model('Notification', notificationSchema);
