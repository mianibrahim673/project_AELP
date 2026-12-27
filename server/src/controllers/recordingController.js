import { RECORDING_RULES } from '../config/liveClasses.js';
import LiveClass from '../models/LiveClass.js';
import { privateStorage, wasStopped } from '../services/storage.js';
import { checkVideoFile } from '../services/videoFile.js';
import { HttpError } from '../utils/httpError.js';
import { readUploadHeaders } from '../validators/upload.js';
import { sendVideoFile } from './courseFiles.js';
import { classView, notFound, ownClass, WITH_COURSE } from './liveClassController.js';

// The recordings of live classes for their instructor. The student's side is in classRoomController.js.

const CLASSES_SHOWN = 100;
const MAX_TOTAL = RECORDING_RULES.maxTotalMegabytes * 1024 * 1024;

export const recordingNotFound = () => new HttpError(404, 'Recording not found');

const withRecording = (liveClass) => ({
  ...classView(liveClass),
  recording: liveClass.recording && {
    name: liveClass.recording.name,
    size: liveClass.recording.size,
    duration: liveClass.recording.duration,
    uploadedAt: liveClass.recording.uploadedAt,
    shared: liveClass.recording.shared,
  },
});

// All recordings, and the last classes that have none.
export async function listRecordings(req, res) {
  const past = { instructor: req.user._id, endsAt: { $lte: new Date() } };
  const [recorded, others] = await Promise.all([
    LiveClass.find({ ...past, recording: { $ne: null } }).sort({ startsAt: -1 }).populate(WITH_COURSE),
    LiveClass.find({ ...past, recording: null }).sort({ startsAt: -1 }).limit(CLASSES_SHOWN).populate(WITH_COURSE),
  ]);
  res.json({ recorded: recorded.map(withRecording), others: others.map(classView), rules: RECORDING_RULES });
}

// Refuses a file that does not fit with the other recordings of the instructor.
async function checkRoom(instructor, size) {
  const [used] = await LiveClass.aggregate([
    { $match: { instructor, recording: { $ne: null } } },
    { $group: { _id: null, size: { $sum: '$recording.size' } } },
  ]);
  if ((used?.size ?? 0) + size > MAX_TOTAL) {
    throw new HttpError(409, `Your recordings can have up to ${RECORDING_RULES.maxTotalMegabytes} MB in total. Remove one first.`);
  }
}

// Only for a class that has ended and has no recording yet. Students see it after it is shared.
export async function saveRecording(req, res) {
  const own = ownClass(req);
  const { name, size } = readUploadHeaders(req, RECORDING_RULES, 'Choose an MP4 video');
  // Before the video is read, so a refused one is not saved first.
  const liveClass = await LiveClass.findOne(own);
  if (!liveClass) throw notFound();
  if (liveClass.endsAt > new Date()) throw new HttpError(409, 'Upload the recording after the class has ended');
  const hasOne = () => new HttpError(409, 'This class already has a recording. Remove it first.');
  if (liveClass.recording) throw hasOne();
  await checkRoom(own.instructor, size);

  let duration;
  let file;
  try {
    file = await privateStorage.receive(req, 'mp4', async (path) => {
      duration = await checkVideoFile(path);
    });
  } catch (error) {
    if (wasStopped(error)) return; // nobody waits for an answer
    throw error;
  }

  let saved;
  try {
    // Another upload may have ended in the meantime.
    await checkRoom(own.instructor, size);
    saved = await LiveClass.findOneAndUpdate(
      { ...own, recording: null },
      { $set: { recording: { file, name, size, duration, uploadedAt: new Date(), shared: false } } },
      { returnDocument: 'after', runValidators: true },
    ).populate(WITH_COURSE);
    if (!saved) throw (await LiveClass.exists(own)) ? hasOne() : notFound();
  } catch (error) {
    await privateStorage.discard(file);
    throw error;
  }
  res.status(201).json({ liveClass: withRecording(saved) });
}

export async function shareRecording(req, res) {
  const shared = req.body?.shared;
  if (typeof shared !== 'boolean') throw new HttpError(400, 'Choose yes or no');
  const liveClass = await LiveClass.findOneAndUpdate(
    { ...ownClass(req), recording: { $ne: null } },
    { $set: { 'recording.shared': shared } },
    { returnDocument: 'after' },
  ).populate(WITH_COURSE);
  if (!liveClass) throw recordingNotFound();
  res.json({ liveClass: withRecording(liveClass) });
}

export async function deleteRecording(req, res) {
  const before = await LiveClass.findOneAndUpdate(
    { ...ownClass(req), recording: { $ne: null } },
    { $set: { recording: null } },
    { returnDocument: 'before' },
  );
  if (!before) throw recordingNotFound();
  await privateStorage.discard(before.recording.file);
  res.json({ deleted: true });
}

export async function playRecording(req, res) {
  const liveClass = await LiveClass.findOne(ownClass(req));
  await sendVideoFile(res, liveClass?.recording?.file, recordingNotFound);
}
