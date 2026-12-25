import mongoose from 'mongoose';
import InstructorProfile from '../models/InstructorProfile.js';
import Proof from '../models/Proof.js';
import { prepareProof } from '../services/proof.js';
import { privateStorage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';

// Every search includes the logged-in user. The proof of someone else is "not found", so the
// answer does not even tell that it exists.

const CONTENT_TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg' };

function readId(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Qualification not found');
  return req.params.id;
}

export async function saveProof(req, res) {
  const owner = { user: req.user._id, qualification: readId(req) };
  const exists = await InstructorProfile.exists({ user: owner.user, 'qualifications._id': owner.qualification });
  if (!exists) throw new HttpError(404, 'Qualification not found');

  const { file, type } = await prepareProof(req.body);
  const name = await privateStorage.save(file, type);

  let before;
  try {
    // Returns the proof as it was before, or null for the first one.
    before = await Proof.findOneAndUpdate(
      owner,
      { $set: { file: name, type } },
      { upsert: true, returnDocument: 'before' },
    );
  } catch (error) {
    await privateStorage.discard(name);
    throw error;
  }

  if (before) await privateStorage.discard(before.file);
  res.json({ proof: type });
}

export async function openProof(req, res) {
  const proof = await Proof.findOne({ user: req.user._id, qualification: readId(req) });
  if (!proof) throw new HttpError(404, 'Proof not found');

  let file;
  try {
    file = await privateStorage.read(proof.file);
  } catch (error) {
    if (error.code === 'ENOENT') throw new HttpError(404, 'Proof not found');
    throw error;
  }

  // It is downloaded and never shown as a page of this site, and no browser or proxy keeps a copy.
  res.set({
    'Content-Type': CONTENT_TYPES[proof.type],
    'Content-Disposition': `attachment; filename="proof.${proof.type}"`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  });
  res.send(file);
}

export async function deleteProof(req, res) {
  const proof = await Proof.findOneAndDelete({ user: req.user._id, qualification: readId(req) });
  if (proof) await privateStorage.discard(proof.file);
  res.json({ proof: null });
}

// Deletes the proofs of qualifications that are no longer in the profile.
export async function deleteOtherProofs(user, qualifications) {
  const old = { user: user._id, qualification: { $nin: qualifications.map(({ _id }) => _id) } };
  let proof = await Proof.findOneAndDelete(old);
  while (proof) {
    await privateStorage.discard(proof.file);
    proof = await Proof.findOneAndDelete(old);
  }
}
