import mongoose from 'mongoose';
import Activity from '../models/Activity.js';

// Does the work and writes it in the activity log, together or not at all.
// work(session) returns { target, details, result }. This returns the result.
export async function logged(staff, action, work) {
  let result;
  await mongoose.connection.transaction(async (session) => {
    const done = await work(session);
    result = done.result;
    const { target, details = '' } = done;
    await Activity.create([{ staff: staff._id, staffName: staff.fullName, action, target, details }], { session });
  });
  return result;
}
