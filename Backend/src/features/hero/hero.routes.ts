import { Router } from 'express';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.js';
import { validate } from '../../shared/middlewares/validate.js';
import { heroController } from './hero.controller.js';
import { updateHeroConfigSchema } from './hero.schema.js';

const router = Router();
const adminGuard = [requireAuth, requireRole('super_admin', 'admin')] as const;

// Public & Admin GET hero configuration
router.get('/', heroController.getConfig);

// Protected Admin update & reset endpoints
router.put('/', ...adminGuard, validate({ body: updateHeroConfigSchema }), heroController.updateConfig);
router.post('/reset', ...adminGuard, heroController.resetConfig);

export const heroRoutes = router;
