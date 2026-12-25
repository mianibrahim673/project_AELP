import mongoose from 'mongoose';
import PortfolioItem from '../models/PortfolioItem.js';
import { prepareCover } from '../services/photo.js';
import { storage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';
import { parsePortfolioItem } from '../validators/profile.js';
import { coverHandlers } from './coverHandlers.js';

const MAX_ITEMS = 12;
const notFound = () => new HttpError(404, 'Project not found');

const itemView = ({ id, title, description, link, skills, cover }) => ({
  id,
  title,
  description,
  link,
  skills,
  coverUrl: storage.url(cover),
});

// Every search includes the logged-in user, so the project of someone else is "not found".
function ownItem(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
  return { _id: req.params.id, user: req.user._id };
}

// Newest first.
export async function findPortfolio(user) {
  const items = await PortfolioItem.find({ user: user._id }).sort({ createdAt: -1, _id: -1 });
  return items.map(itemView);
}

export async function addPortfolioItem(req, res) {
  const details = parsePortfolioItem(req.body);
  if ((await PortfolioItem.countDocuments({ user: req.user._id })) >= MAX_ITEMS) {
    throw new HttpError(409, `You can show up to ${MAX_ITEMS} projects. Delete one first.`);
  }
  const item = await PortfolioItem.create({ ...details, user: req.user._id });
  res.status(201).json({ item: itemView(item) });
}

export async function changePortfolioItem(req, res) {
  const details = parsePortfolioItem(req.body);
  const item = await PortfolioItem.findOneAndUpdate(
    ownItem(req),
    { $set: details },
    { returnDocument: 'after', runValidators: true },
  );
  if (!item) throw notFound();
  res.json({ item: itemView(item) });
}

export async function deletePortfolioItem(req, res) {
  const item = await PortfolioItem.findOneAndDelete(ownItem(req));
  if (!item) throw notFound();
  if (item.cover) await storage.discard(item.cover);
  res.json({ deleted: true });
}

export const { save: saveCover, remove: deleteCover } = coverHandlers({
  Model: PortfolioItem,
  findOwn: ownItem,
  prepare: prepareCover,
  notFound,
  view: ({ cover }) => ({ coverUrl: storage.url(cover) }),
});
