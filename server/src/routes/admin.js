import { Router } from 'express';
import {
  addCategory,
  changeCategory,
  deleteCategory,
  listCategories,
} from '../controllers/categoryController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { requireRole } from '../middleware/requireRole.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Everything here is only for admins.
export function createAdminRouter() {
  const router = Router();
  router.use(requireDatabase, requireAuth, requireRole('admin'));

  router.route('/categories').get(asyncHandler(listCategories)).post(asyncHandler(addCategory));
  router.route('/categories/:id').put(asyncHandler(changeCategory)).delete(asyncHandler(deleteCategory));

  return router;
}
