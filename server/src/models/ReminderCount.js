import mongoose from 'mongoose';

// How many reminder emails were sent on one day in Pakistan. _id is the day, such as "2026-12-31".
const reminderCountSchema = new mongoose.Schema({
  _id: String,
  emails: { type: Number, required: true },
});

export default mongoose.model('ReminderCount', reminderCountSchema);
