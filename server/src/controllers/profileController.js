import InstructorProfile from '../models/InstructorProfile.js';
import User from '../models/User.js';
import { preparePhoto } from '../services/photo.js';
import { storage } from '../services/storage.js';
import { parseInstructorProfile } from '../validators/profile.js';

// The user is always req.user, never an id from the request, so nobody can reach another profile.

// Shared by the profiles of every role.
const sharedPart = (user) => ({ fullName: user.fullName, photoUrl: storage.url(user.photo) });

const instructorView = (user, profile) => ({
  ...sharedPart(user),
  headline: profile?.headline ?? '',
  bio: profile?.bio ?? '',
  language: profile?.language ?? '',
  website: profile?.website ?? '',
  verified: profile?.verified ?? false,
});

export async function getInstructorProfile(req, res) {
  const profile = await InstructorProfile.findOne({ user: req.user._id });
  res.json({ profile: instructorView(req.user, profile) });
}

export async function saveInstructorProfile(req, res) {
  const { fullName, details } = parseInstructorProfile(req.body);
  // A verified profile with a new name needs a new review.
  if (fullName !== req.user.fullName) details.verified = false;

  // Creates the profile the first time and changes it after that.
  const profile = await InstructorProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: details },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  const user = await User.findByIdAndUpdate(req.user._id, { $set: { fullName } }, { returnDocument: 'after' });

  res.json({ profile: instructorView(user, profile) });
}

export async function savePhoto(req, res) {
  const photo = await storage.save(await preparePhoto(req.body), 'jpg');

  let before;
  try {
    // Returns the user as it was before, so the old photo is known even when two uploads meet.
    before = await User.findByIdAndUpdate(req.user._id, { $set: { photo } }, { returnDocument: 'before' });
  } catch (error) {
    await storage.remove(photo);
    throw error;
  }

  if (before?.photo) {
    // The new photo is already saved, so a leftover file is only worth a note in the log.
    await storage.remove(before.photo).catch((error) => console.error('Old photo not deleted:', error.message));
  }
  res.json({ photoUrl: storage.url(photo) });
}
