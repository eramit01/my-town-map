import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { dashboardService } from './dashboard.service.js';

const router = Router();

router.get(
  '/stats',
  requireAuth,
  requirePermission('dashboard:view'),
  async (req: Request, res: Response) => {
    const range = typeof req.query.range === 'string' ? req.query.range : 'all';
    const stats = await dashboardService.getStats(range);
    sendSuccess(res, stats);
  },
);

export const dashboardRoutes = router;
