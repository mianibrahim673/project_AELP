import mongoose from 'mongoose';

// A student who has joined a live class. joinedAt is the first click on "Join". The meeting itself
// is on another service, so this website does not know when somebody left.
const attendanceSchema = new mongoose.Schema({
  liveClass: { type: mongoose.Schema.Types.ObjectId, ref: 'LiveClass', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  joinedAt: { type: Date, required: true },
});

// Every student once in each class. A second click does not change the time.
attendanceSchema.index({ liveClass: 1, student: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
