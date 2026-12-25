import { dbPool } from '../../config/database.js';
import type { AuthenticatedUser } from '../types/express.js';

export interface AuditLogInput {
  actor?: AuthenticatedUser | null;
  actorName?: string | null;
  actorRole?: string | null;
  module: string;
  action: string;
  entityType?: string | null;
  entityId?: string | number | null;
  summary: string;
  ipAddress?: string | null;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await dbPool.execute(
      `INSERT INTO audit_logs
        (actor_user_id, actor_name, actor_role, module, action, entity_type, entity_id, summary, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.actor?.id ?? null,
        input.actor?.name ?? input.actorName ?? 'System',
        input.actor?.role ?? input.actorRole ?? null,
        input.module,
        input.action,
        input.entityType ?? null,
        input.entityId !== undefined && input.entityId !== null ? String(input.entityId) : null,
        input.summary.slice(0, 320),
        input.ipAddress ?? null,
      ],
    );
  } catch {
    // Audit logging must never crash primary business transactions
  }
}
