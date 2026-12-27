import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    options: { type: [String], required: true },
    correct: { type: Number, required: true },
  },
  { _id: false },
);

// One student taking a quiz once. The questions are a copy in the order of this student, so a later change
// of the quiz never changes an old result. The score is not saved: services/quizAttempts.js counts it.
const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    questions: { type: [questionSchema], required: true },
    passPercent: { type: Number, required: true },
    // For each question the position of the chosen option, or null.
    answers: { type: [Number], required: true },
    // When the time is over, or null for no limit.
    endsAt: { type: Date, default: null },
    // true until the student submits or the time is over.
    running: { type: Boolean, default: true },
    submittedAt: { type: Date, default: null },
  },
  { timestamps: { updatedAt: false } },
);

quizAttemptSchema.index({ student: 1, quiz: 1 });
// Only one running attempt, also after a double click or in two tabs.
quizAttemptSchema.index(
  { quiz: 1, student: 1 },
  { unique: true, partialFilterExpression: { running: true } },
);

export default mongoose.model('QuizAttempt', quizAttemptSchema);
