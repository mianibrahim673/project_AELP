import mongoose from 'mongoose';

// A question of a student during a live class.
const classQuestionSchema = new mongoose.Schema(
  {
    liveClass: { type: mongoose.Schema.Types.ObjectId, ref: 'LiveClass', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
    // When the instructor marked it as answered, or null.
    answeredAt: { type: Date, default: null },
    // A random text from the page. The same request a second time has the same one.
    requestId: { type: String, required: true },
  },
  { timestamps: { updatedAt: false } },
);

classQuestionSchema.index({ liveClass: 1, createdAt: 1, _id: 1 });
// Stops a double click from asking the same question twice.
classQuestionSchema.index({ liveClass: 1, student: 1, requestId: 1 }, { unique: true });

export default mongoose.model('ClassQuestion', classQuestionSchema);
