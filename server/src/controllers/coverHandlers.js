import { storage } from '../services/storage.js';

// The handlers that save and remove the cover picture of something, for example a course.
// Model: it has the field "cover" with the name of the file, or null.
// findOwn(req): the search for the user's own item. prepare: checks and redraws the picture.
// notFound(): the error when there is no such item. view(item): the answer.
export function coverHandlers({ Model, findOwn, prepare, notFound, view }) {
  // Sets the cover, or removes it with null, and deletes the old file.
  async function replace(own, cover) {
    const item = await Model.findOneAndUpdate(own, { $set: { cover } }, { returnDocument: 'before' });
    if (!item) throw notFound();
    if (item.cover) await storage.discard(item.cover);
    item.cover = cover;
    return view(item);
  }

  async function save(req, res) {
    const own = findOwn(req);
    if (!(await Model.exists(own))) throw notFound();

    const cover = await storage.save(await prepare(req.body), 'jpg');
    try {
      res.json(await replace(own, cover));
    } catch (error) {
      await storage.discard(cover);
      throw error;
    }
  }

  async function remove(req, res) {
    res.json(await replace(findOwn(req), null));
  }

  return { save, remove };
}
