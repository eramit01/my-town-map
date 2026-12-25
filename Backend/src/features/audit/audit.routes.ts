import { Router, type Request, type Response } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';

interface AuditRow extends RowDataPacket {
  id: number;
  actor_user_id: number | null;
  actor_name: string | null;
  actor_role: string | null;
  module: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string;
  ip_address: string | null;
  created_at: Date | string;
}

const router = Router();

router.get('/', requireAuth, requirePermission('audit:view'), async (req: Request, res: Response) => {
  const moduleFilter =
    typeof req.query.module === 'string' && req.query.module !== 'all'
      ? req.query.module.trim()
      : undefined;
  const where = moduleFilter ? 'WHERE module = ?' : '';
  const params = moduleFilter ? [moduleFilter] : [];

  const [rows] = await dbPool.query<AuditRow[]>(
    `SELECT * FROM audit_logs ${where} ORDER BY created_at DESC LIMIT 150`,
    params,
  );

  sendSuccess(
    res,
    rows.map((r) => ({
      id: r.id,
      actorUserId: r.actor_user_id,
      actorName: r.actor_name,
      actorRole: r.actor_role,
      module: r.module,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      summary: r.summary,
      ipAddress: r.ip_address,
      createdAt:
        r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
    })),
  );
});

export const auditRoutes = router;
