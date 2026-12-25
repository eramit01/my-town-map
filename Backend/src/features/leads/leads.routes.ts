import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { optionalAuth, requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { validate } from '../../shared/middlewares/validate.js';
import { leadsController } from './leads.controller.js';
import {
  addLeadActivitySchema,
  createLeadSchema,
  createManualLeadSchema,
  leadIdParamSchema,
  updateLeadSchema,
} from './leads.schema.js';

const router = Router();

const leadSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

// Public inquiry submission (optionally attaches signed-in user)
router.post('/', leadSubmitLimiter, optionalAuth, validate({ body: createLeadSchema }), leadsController.create);

// Signed-in customer's own inquiries
router.get('/my', requireAuth, leadsController.listMine);

// Staff CRM routes (named routes BEFORE /:id)
router.get('/export', requireAuth, requirePermission('leads:export'), leadsController.exportCsv);
router.post(
  '/manual',
  requireAuth,
  requirePermission('leads:create'),
  validate({ body: createManualLeadSchema }),
  leadsController.createManual,
);
router.get('/', requireAuth, requirePermission('leads:view'), leadsController.listStaff);
router.get(
  '/:id',
  requireAuth,
  requirePermission('leads:view'),
  validate({ params: leadIdParamSchema }),
  leadsController.getById,
);
router.patch(
  '/:id',
  requireAuth,
  requirePermission('leads:edit'),
  validate({ params: leadIdParamSchema, body: updateLeadSchema }),
  leadsController.update,
);
router.post(
  '/:id/activities',
  requireAuth,
  requirePermission('leads:edit'),
  validate({ params: leadIdParamSchema, body: addLeadActivitySchema }),
  leadsController.addActivity,
);
router.delete(
  '/:id',
  requireAuth,
  requirePermission('leads:delete'),
  validate({ params: leadIdParamSchema }),
  leadsController.remove,
);

export const leadsRoutes = router;
