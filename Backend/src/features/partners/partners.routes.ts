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

interface PartnerRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  developer_query: string;
  logo_url: string;
  row_group: number;
  tagline: string | null;
  is_active: number;
  display_order: number;
}

const createPartnerSchema = z.object({
  name: z.string().trim().min(2).max(140),
  developerQuery: z.string().trim().min(2).max(120),
  logoUrl: z.string().trim().min(1).max(500),
  rowGroup: z.coerce.number().int().min(1).max(2).default(1),
  tagline: z.string().trim().max(200).nullable().optional(),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

const updatePartnerSchema = createPartnerSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'At least one field is required' },
);

const idParam = z.object({ id: z.coerce.number().int().positive() });

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

function mapRow(r: PartnerRow) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    developerQuery: r.developer_query,
    logoUrl: r.logo_url,
    rowGroup: (r.row_group === 2 ? 2 : 1) as 1 | 2,
    tagline: r.tagline,
    isActive: Boolean(r.is_active),
    displayOrder: r.display_order,
  };
}

const router = Router();
const guard = [requireAuth, requirePermission('cms:manage')] as const;

router.get('/public', async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<PartnerRow[]>(
    'SELECT * FROM partners WHERE is_active = 1 ORDER BY row_group ASC, display_order ASC, id ASC',
  );
  sendSuccess(res, rows.map(mapRow));
});

router.get('/', ...guard, async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<PartnerRow[]>(
    'SELECT * FROM partners ORDER BY row_group ASC, display_order ASC, id ASC',
  );
  sendSuccess(res, rows.map(mapRow));
});

router.post('/', ...guard, validate({ body: createPartnerSchema }), async (req: Request, res: Response) => {
  const b = req.body as z.infer<typeof createPartnerSchema>;
  const slug = `${slugify(b.name)}-${Date.now().toString().slice(-4)}`;
  const [resIns] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO partners (name, slug, developer_query, logo_url, row_group, tagline, is_active, display_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      b.name,
      slug,
      b.developerQuery,
      b.logoUrl,
      b.rowGroup,
      b.tagline ?? null,
      b.isActive ? 1 : 0,
      b.displayOrder,
    ],
  );
  await recordAuditLog({
    actor: req.user,
    module: 'partners',
    action: 'create',
    entityType: 'partner',
    entityId: resIns.insertId,
    summary: `Added developer partner "${b.name}"`,
    ipAddress: req.ip,
  });
  sendSuccess(res, { id: resIns.insertId, slug, ...b }, { statusCode: 201, message: 'Partner added' });
});

router.put(
  '/:id',
  ...guard,
  validate({ params: idParam, body: updatePartnerSchema }),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const b = req.body as z.infer<typeof updatePartnerSchema>;
    const fields: string[] = [];
    const values: (string | number | null)[] = [];

    if (b.name !== undefined) {
      fields.push('name = ?');
      values.push(b.name);
    }
    if (b.developerQuery !== undefined) {
      fields.push('developer_query = ?');
      values.push(b.developerQuery);
    }
    if (b.logoUrl !== undefined) {
      fields.push('logo_url = ?');
      values.push(b.logoUrl);
    }
    if (b.rowGroup !== undefined) {
      fields.push('row_group = ?');
      values.push(b.rowGroup);
    }
    if (b.tagline !== undefined) {
      fields.push('tagline = ?');
      values.push(b.tagline);
    }
    if (b.isActive !== undefined) {
      fields.push('is_active = ?');
      values.push(b.isActive ? 1 : 0);
    }
    if (b.displayOrder !== undefined) {
      fields.push('display_order = ?');
      values.push(b.displayOrder);
    }

    values.push(id);
    const [resUpd] = await dbPool.execute<ResultSetHeader>(
      `UPDATE partners SET ${fields.join(', ')} WHERE id = ?`,
      values,
    );
    if (resUpd.affectedRows === 0) throw AppError.notFound('Partner not found');
    sendSuccess(res, { id, ...b }, { message: 'Partner updated' });
  },
);

router.delete('/:id', ...guard, validate({ params: idParam }), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [resDel] = await dbPool.execute<ResultSetHeader>('DELETE FROM partners WHERE id = ?', [id]);
  if (resDel.affectedRows === 0) throw AppError.notFound('Partner not found');
  sendSuccess(res, { id }, { message: 'Partner deleted' });
});

export const partnersRoutes = router;
