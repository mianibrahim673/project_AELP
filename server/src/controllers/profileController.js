import ClientProfile from '../models/ClientProfile.js';
import FreelancerProfile from '../models/FreelancerProfile.js';
import InstructorProfile from '../models/InstructorProfile.js';
import Proof from '../models/Proof.js';
import StudentProfile from '../models/StudentProfile.js';
import User from '../models/User.js';
import { preparePhoto } from '../services/photo.js';
import { storage } from '../services/storage.js';
import {
  parseClientProfile,
  parseFreelancerBackground,
  parseFreelancerProfile,
  parseInstructorBackground,
  parseInstructorHours,
  parseInstructorProfile,
  parseStudentProfile,
} from '../validators/profile.js';
import { findPortfolio } from './portfolioController.js';
import { deleteOtherProofs } from './proofController.js';

// The user is always req.user, never an id from the request, so nobody can reach another profile.

// The part of a profile that every role shares.
const sharedPart = (user) => ({ fullName: user.fullName, photoUrl: storage.url(user.photo) });

const experienceView = (profile) =>
  (profile?.experience ?? []).map(({ id, role, startYear, endYear }) => ({ id, role, startYear, endYear }));

// What everyone may see of an instructor. Never the email or anything about the proof files.
export const publicInstructorView = (user, profile) => ({
  ...sharedPart(user),
  headline: profile?.headline ?? '',
  bio: profile?.bio ?? '',
  language: profile?.language ?? '',
  website: profile?.website ?? '',
  verified: profile?.verified ?? false,
  qualifications: (profile?.qualifications ?? []).map(({ id, title, institution, year }) => ({
    id,
    title,
    institution,
    year,
  })),
  experience: experienceView(profile),
  skills: profile?.skills ?? [],
  hours: (profile?.hours ?? []).map(({ day, from, to }) => ({ day, from, to })),
});

async function instructorView(user, profile) {
  const proofs = await Proof.find({ user: user._id });
  // pdf, jpg, or null when there is no file.
  const proofOf = (id) => proofs.find(({ qualification }) => qualification.equals(id))?.type ?? null;
  const view = publicInstructorView(user, profile);
  return { ...view, qualifications: view.qualifications.map((one) => ({ ...one, proof: proofOf(one.id) })) };
}

const clientView = (user, profile) => ({
  ...sharedPart(user),
  email: user.email,
  emailVerified: user.emailVerified,
  companyName: profile?.companyName ?? '',
  industry: profile?.industry ?? '',
  location: profile?.location ?? '',
  about: profile?.about ?? '',
});

const studentView = (user, profile) => ({
  ...sharedPart(user),
  email: user.email,
  // From sign-up. The page offers it as a skill to learn, but only the student can add it.
  mainInterest: user.mainInterest ?? '',
  city: profile?.city ?? '',
  education: profile?.education ?? '',
  about: profile?.about ?? '',
  teaches: profile?.teaches ?? [],
  learns: profile?.learns ?? [],
});

const freelancerView = async (user, profile) => ({
  ...sharedPart(user),
  title: profile?.title ?? '',
  overview: profile?.overview ?? '',
  hourlyRate: profile?.hourlyRate ?? null,
  availability: profile?.availability ?? '',
  city: profile?.city ?? '',
  language: profile?.language ?? '',
  skills: profile?.skills ?? [],
  experience: experienceView(profile),
  portfolio: await findPortfolio(user),
});

// The two requests of one role. Model holds the details of that role, parse checks the form and
// view chooses what is sent back.
const profileHandlers = (Model, parse, view) => ({
  async get(req, res) {
    const profile = await Model.findOne({ user: req.user._id });
    res.json({ profile: await view(req.user, profile) });
  },

  async save(req, res) {
    const { fullName, details } = parse(req.body);
    // The name belongs to every role, so a new one ends the instructor's verification
    // no matter which profile it was changed in.
    if (fullName !== req.user.fullName) {
      await InstructorProfile.updateOne({ user: req.user._id }, { $set: { verified: false } });
    }

    // Creates the profile the first time and changes it after that.
    const profile = await Model.findOneAndUpdate(
      { user: req.user._id },
      { $set: details },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { fullName } }, { returnDocument: 'after' });

    res.json({ profile: await view(user, profile) });
  },
});

export const instructorProfile = profileHandlers(InstructorProfile, parseInstructorProfile, instructorView);
export const studentProfile = profileHandlers(StudentProfile, parseStudentProfile, studentView);
export const freelancerProfile = profileHandlers(FreelancerProfile, parseFreelancerProfile, freelancerView);
export const clientProfile = profileHandlers(ClientProfile, parseClientProfile, clientView);

// The tab "Weekly hours" of the instructor's page.
export async function saveInstructorHours(req, res) {
  const hours = parseInstructorHours(req.body);
  const profile = await InstructorProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: { hours } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  res.json({ profile: await instructorView(req.user, profile) });
}

// The second tab of the instructor's page.
export async function saveInstructorBackground(req, res) {
  const { qualifications, experience, skills } = parseInstructorBackground(req.body);

  // A qualification keeps its id only when this user already has it, so its proof stays with it.
  // Any other id is dropped, and the database gives the entry a new one.
  const before = await InstructorProfile.findOne({ user: req.user._id });
  const ownIds = new Set(before?.qualifications.map(({ id }) => id));
  const list = qualifications.map(({ id, ...item }) => (ownIds.delete(id) ? { ...item, _id: id } : item));

  const profile = await InstructorProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: { qualifications: list, experience, skills } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  await deleteOtherProofs(req.user, profile.qualifications);

  res.json({ profile: await instructorView(req.user, profile) });
}

// The skills and experience on the second tab of the freelancer's page.
export async function saveFreelancerBackground(req, res) {
  const profile = await FreelancerProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: parseFreelancerBackground(req.body) },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  res.json({ profile: await freelancerView(req.user, profile) });
}

export async function savePhoto(req, res) {
  const photo = await storage.save(await preparePhoto(req.body), 'jpg');

  let before;
  try {
    // Returns the user as it was before, so the old photo is known even when two uploads meet.
    before = await User.findByIdAndUpdate(req.user._id, { $set: { photo } }, { returnDocument: 'before' });
  } catch (error) {
    await storage.discard(photo);
    throw error;
  }

  if (before?.photo) await storage.discard(before.photo);
  res.json({ photoUrl: storage.url(photo) });
}
