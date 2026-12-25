import mongoose from 'mongoose';

// One line of work experience. Instructors and freelancers both have a list of these.
export const experienceSchema = new mongoose.Schema({
  role: { type: String, required: true },
  startYear: { type: Number, required: true },
  // null means until today.
  endYear: { type: Number, default: null },
});
