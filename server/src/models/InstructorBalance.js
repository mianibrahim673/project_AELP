import mongoose from 'mongoose';

// How much an instructor has withdrawn in total. What is available is everything earned minus this.
// Every withdrawal changes this one document, so two at the same moment have to wait for each other.
const instructorBalanceSchema = new mongoose.Schema({
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  withdrawn: { type: Number, default: 0, min: 0 },
});

export default mongoose.model('InstructorBalance', instructorBalanceSchema);
