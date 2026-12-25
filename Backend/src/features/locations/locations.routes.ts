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

const LOCATION_LEVELS = ['country', 'state', 'city', 'locality', 'sector', 'landmark'] as const;

const createLocationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .max(160)
    .optional(),
  level: z.enum(LOCATION_LEVELS).default('locality'),
  parentId: z.coerce.number().int().positive().nullable().optional(),
  description: z.string().trim().max(320).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
});

const updateLocationSchema = createLocationSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'At least one field is required' },
);

const idParam = z.object({ id: z.coerce.number().int().positive() });

interface LocationRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  level: (typeof LOCATION_LEVELS)[number];
  parent_id: number | null;
  parent_name?: string | null;
  description: string | null;
  is_featured: number;
  is_active: number;
  display_order: number;
}

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

function mapRow(r: LocationRow) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    level: r.level,
    parentId: r.parent_id,
    parentName: r.parent_name ?? null,
    description: r.description,
    isFeatured: Boolean(r.is_featured),
    isActive: Boolean(r.is_active),
    displayOrder: r.display_order,
  };
}

const router = Router();
const guard = [requireAuth, requirePermission('locations:manage')] as const;

// Public active locations for Hero dropdowns & property filters
router.get('/public', async (req: Request, res: Response) => {
  const level = typeof req.query.level === 'string' ? req.query.level : undefined;
  const where = level
    ? 'WHERE l.is_active = 1 AND l.level = ?'
    : 'WHERE l.is_active = 1';
  const params = level ? [level] : [];

  const [rows] = await dbPool.query<LocationRow[]>(
    `SELECT l.*, p.name AS parent_name
     FROM locations l
     LEFT JOIN locations p ON p.id = l.parent_id
     ${where}
     ORDER BY l.display_order ASC, l.name ASC`,
    params,
  );
  sendSuccess(res, rows.map(mapRow));
});

// Admin list all locations
router.get('/', ...guard, async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<LocationRow[]>(
    `SELECT l.*, p.name AS parent_name
     FROM locations l
     LEFT JOIN locations p ON p.id = l.parent_id
     ORDER BY FIELD(l.level, 'country', 'state', 'city', 'locality', 'sector', 'landmark'), l.display_order ASC, l.name ASC`,
  );
  sendSuccess(res, rows.map(mapRow));
});

router.post('/', ...guard, validate({ body: createLocationSchema }), async (req: Request, res: Response) => {
  const body = req.body as z.infer<typeof createLocationSchema>;
  const slug = body.slug || slugify(`${body.name}-${body.level}`);

  const [dup] = await dbPool.query<RowDataPacket[]>(
    'SELECT id FROM locations WHERE LOWER(name) = LOWER(?) AND level = ? AND (parent_id <=> ?) LIMIT 1',
    [body.name, body.level, body.parentId ?? null],
  );
  if (dup.length > 0) {
    throw AppError.conflict(`Location "${body.name}" already exists at this level`);
  }

  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO locations (name, slug, level, parent_id, description, is_featured, is_active, display_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      body.name,
      slug,
      body.level,
      body.parentId ?? null,
      body.description ?? null,
      body.isFeatured ? 1 : 0,
      body.isActive ? 1 : 0,
      body.displayOrder,
    ],
  );

  await recordAuditLog({
    actor: req.user,
    module: 'locations',
    action: 'create',
    entityType: 'location',
    entityId: result.insertId,
    summary: `Added ${body.level} location "${body.name}"`,
    ipAddress: req.ip,
  });

  const [rows] = await dbPool.query<LocationRow[]>(
    'SELECT l.*, p.name AS parent_name FROM locations l LEFT JOIN locations p ON p.id = l.parent_id WHERE l.id = ? LIMIT 1',
    [result.insertId],
  );
  sendSuccess(res, rows[0] ? mapRow(rows[0]) : null, {
    statusCode: 201,
    message: 'Location created',
  });
});

router.put(
  '/:id',
  ...guard,
  validate({ params: idParam, body: updateLocationSchema }),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const body = req.body as z.infer<typeof updateLocationSchema>;
    if (body.parentId === id) {
      throw AppError.badRequest('A location cannot be its own parent');
    }

    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    if (body.name !== undefined) {
      fields.push('name = ?');
      values.push(body.name);
    }
    if (body.level !== undefined) {
      fields.push('level = ?');
      values.push(body.level);
    }
    if (body.parentId !== undefined) {
      fields.push('parent_id = ?');
      values.push(body.parentId);
    }
    if (body.description !== undefined) {
      fields.push('description = ?');
      values.push(body.description);
    }
    if (body.isFeatured !== undefined) {
      fields.push('is_featured = ?');
      values.push(body.isFeatured ? 1 : 0);
    }
    if (body.isActive !== undefined) {
      fields.push('is_active = ?');
      values.push(body.isActive ? 1 : 0);
    }
    if (body.displayOrder !== undefined) {
      fields.push('display_order = ?');
      values.push(body.displayOrder);
    }

    values.push(id);
    const [result] = await dbPool.execute<ResultSetHeader>(
      `UPDATE locations SET ${fields.join(', ')} WHERE id = ?`,
      values,
    );
    if (result.affectedRows === 0) throw AppError.notFound('Location not found');

    const [rows] = await dbPool.query<LocationRow[]>(
      'SELECT l.*, p.name AS parent_name FROM locations l LEFT JOIN locations p ON p.id = l.parent_id WHERE l.id = ? LIMIT 1',
      [id],
    );
    sendSuccess(res, rows[0] ? mapRow(rows[0]) : null, { message: 'Location updated' });
  },
);

router.delete('/:id', ...guard, validate({ params: idParam }), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [result] = await dbPool.execute<ResultSetHeader>('DELETE FROM locations WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw AppError.notFound('Location not found');

  await recordAuditLog({
    actor: req.user,
    module: 'locations',
    action: 'delete',
    entityType: 'location',
    entityId: id,
    summary: `Deleted location #${id}`,
    ipAddress: req.ip,
  });

  sendSuccess(res, { id }, { message: 'Location deleted' });
});

export const locationsRoutes = router;
