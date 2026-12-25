import { Router } from 'express';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.js';
import { validate } from '../../shared/middlewares/validate.js';
import { announcementsController } from './announcements.controller.js';
import {
  announcementIdParamSchema,
  createAnnouncementSchema,
  reorderAnnouncementsSchema,
  toggleAnnouncementSchema,
  updateAnnouncementSchema,
} from './announcements.schema.js';

const router = Router();
const adminGuard = [requireAuth, requireRole('super_admin', 'admin')] as const;

// Public endpoint consumed by the Frontend top header announcement bar
router.get('/active', announcementsController.listActive);

// Protected Admin management endpoints
router.get('/', ...adminGuard, announcementsController.listAll);
router.patch(
  '/reorder',
  ...adminGuard,
  validate({ body: reorderAnnouncementsSchema }),
  announcementsController.reorder,
);
router.get(
  '/:id',
  ...adminGuard,
  validate({ params: announcementIdParamSchema }),
  announcementsController.getById,
);
router.post(
  '/',
  ...adminGuard,
  validate({ body: createAnnouncementSchema }),
  announcementsController.create,
);
router.put(
  '/:id',
  ...adminGuard,
  validate({ params: announcementIdParamSchema, body: updateAnnouncementSchema }),
  announcementsController.update,
);
router.patch(
  '/:id/toggle',
  ...adminGuard,
  validate({ params: announcementIdParamSchema, body: toggleAnnouncementSchema }),
  announcementsController.toggleActive,
);
router.delete(
  '/:id',
  ...adminGuard,
  validate({ params: announcementIdParamSchema }),
  announcementsController.remove,
);

export const announcementsRoutes = router;
