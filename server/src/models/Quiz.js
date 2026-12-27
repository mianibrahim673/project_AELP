import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: { type: [String], required: true },
  // The position of the one correct option: 0 is the first. Students must never get it before they submit.
  correct: { type: Number, required: true, min: 0, validate: Number.isInteger },
});

// A quiz of one course. Every question counts 1 mark.
const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true },
    questions: { type: [questionSchema], required: true },
    // A student passes with this part of the marks, or more.
    passPercent: { type: Number, required: true, min: 1, max: 100, validate: Number.isInteger },
    // In minutes, or null for no limit.
    timeLimit: { type: Number, default: null },
    // Whether students can take it now.
    isOpen: { type: Boolean, default: false },
    // Whether every student gets the questions in another order.
    shuffle: { type: Boolean, default: false },
    // Whether students see the correct answers after they submit.
    showAnswers: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model('Quiz', quizSchema);
