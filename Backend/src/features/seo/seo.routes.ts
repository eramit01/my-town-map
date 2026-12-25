import { Router, type Request, type Response } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { validate } from '../../shared/middlewares/validate.js';
import { recordAuditLog } from '../../shared/services/audit.service.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';

const redirectSchema = z
  .object({
    sourcePath: z
      .string()
      .trim()
      .min(2)
      .max(300)
      .refine((v) => v.startsWith('/'), { message: 'Source path must start with /' }),
    targetPath: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .refine((v) => v.startsWith('/') || v.startsWith('http://') || v.startsWith('https://'), {
        message: 'Target path must start with / or http(s)://',
      }),
    statusCode: z.coerce.number().int().refine((c) => c === 301 || c === 302, {
      message: 'Status code must be 301 or 302',
    }).default(301),
    isActive: z.boolean().default(true),
  })
  .refine((d) => d.sourcePath !== d.targetPath, {
    message: 'Source path and target path cannot be identical (prevents redirect loop)',
    path: ['targetPath'],
  });

const idParam = z.object({ id: z.coerce.number().int().positive() });

interface RedirectRow extends RowDataPacket {
  id: number;
  source_path: string;
  target_path: string;
  status_code: number;
  is_active: number;
  hits: number;
  created_at: Date | string;
}

const router = Router();
const guard = [requireAuth, requirePermission('seo:manage')] as const;

// Public lookup for active redirects
router.get('/redirects/active', async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<RedirectRow[]>(
    'SELECT * FROM seo_redirects WHERE is_active = 1 ORDER BY id DESC',
  );
  sendSuccess(
    res,
    rows.map((r) => ({
      id: r.id,
      sourcePath: r.source_path,
      targetPath: r.target_path,
      statusCode: r.status_code,
    })),
  );
});

router.get('/redirects', ...guard, async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<RedirectRow[]>('SELECT * FROM seo_redirects ORDER BY id DESC');
  sendSuccess(
    res,
    rows.map((r) => ({
      id: r.id,
      sourcePath: r.source_path,
      targetPath: r.target_path,
      statusCode: r.status_code,
      isActive: Boolean(r.is_active),
      hits: r.hits,
      createdAt:
        r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
    })),
  );
});

router.post('/redirects', ...guard, validate({ body: redirectSchema }), async (req: Request, res: Response) => {
  const body = req.body as z.infer<typeof redirectSchema>;
  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO seo_redirects (source_path, target_path, status_code, is_active)
     VALUES (?, ?, ?, ?)`,
    [body.sourcePath, body.targetPath, body.statusCode, body.isActive ? 1 : 0],
  );

  await recordAuditLog({
    actor: req.user,
    module: 'seo',
    action: 'create_redirect',
    entityType: 'seo_redirect',
    entityId: result.insertId,
    summary: `Added ${body.statusCode} redirect ${body.sourcePath} -> ${body.targetPath}`,
    ipAddress: req.ip,
  });

  sendSuccess(
    res,
    { id: result.insertId, ...body, hits: 0 },
    { statusCode: 201, message: 'Redirect created' },
  );
});

router.delete('/redirects/:id', ...guard, validate({ params: idParam }), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [result] = await dbPool.execute<ResultSetHeader>('DELETE FROM seo_redirects WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw AppError.notFound('Redirect not found');
  sendSuccess(res, { id }, { message: 'Redirect deleted' });
});

export const seoRoutes = router;
