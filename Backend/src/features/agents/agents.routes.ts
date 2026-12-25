import { Router } from 'express';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.js';
import { validate } from '../../shared/middlewares/validate.js';
import { agentsController } from './agents.controller.js';
import {
  agentIdParamSchema,
  createAgentSchema,
  toggleAgentSchema,
  updateAgentSchema,
} from './agents.schema.js';

const router = Router();
const adminGuard = [requireAuth, requireRole('super_admin', 'admin')] as const;

router.get('/', agentsController.listPublic);
router.get('/slug/:slug', agentsController.getBySlug);

router.get('/admin', ...adminGuard, agentsController.listAdmin);
router.post('/', ...adminGuard, validate({ body: createAgentSchema }), agentsController.create);
router.put(
  '/:id',
  ...adminGuard,
  validate({ params: agentIdParamSchema, body: updateAgentSchema }),
  agentsController.update,
);
router.patch(
  '/:id/toggle',
  ...adminGuard,
  validate({ params: agentIdParamSchema, body: toggleAgentSchema }),
  agentsController.toggleActive,
);
router.delete(
  '/:id',
  ...adminGuard,
  validate({ params: agentIdParamSchema }),
  agentsController.remove,
);

export const agentsRoutes = router;
