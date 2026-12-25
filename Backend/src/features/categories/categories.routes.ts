import { Router, type Request, type Response } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth, requireRole } from '../../shared/middlewares/auth.js';
import { validate } from '../../shared/middlewares/validate.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';

const ICON_KEYS = [
  'building',
  'sparkles',
  'trending',
  'waves',
  'search',
  'clock',
  'home',
  'landmark',
  'map_pin',
] as const;

const createCategorySchema = z.object({
  title: z.string().trim().min(2).max(100),
  subtitle: z.string().trim().min(2).max(100),
  icon: z.enum(ICON_KEYS).default('building'),
  linkUrl: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine((v) => v.startsWith('/') || v.startsWith('http://') || v.startsWith('https://'), {
      message: 'Link URL must start with / or http(s)://',
    }),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

const updateCategorySchema = createCategorySchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'At least one field is required' },
);

const toggleSchema = z.object({ isActive: z.boolean() });
const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

interface CategoryRow extends RowDataPacket {
  id: number;
  title: string;
  subtitle: string;
  icon: string;
  link_url: string;
  display_order: number;
  is_active: number;
}

function mapRow(r: CategoryRow) {
  return {
    id: r.id,
    title: r.title,
    subtitle: r.subtitle,
    icon: r.icon,
    linkUrl: r.link_url,
    displayOrder: r.display_order,
    isActive: Boolean(r.is_active),
  };
}

const router = Router();
const adminGuard = [requireAuth, requireRole('super_admin', 'admin')] as const;

router.get('/active', async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<CategoryRow[]>(
    'SELECT * FROM browse_categories WHERE is_active = 1 ORDER BY display_order ASC, id ASC',
  );
  sendSuccess(res, rows.map(mapRow));
});

router.get('/', ...adminGuard, async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<CategoryRow[]>(
    'SELECT * FROM browse_categories ORDER BY display_order ASC, id ASC',
  );
  sendSuccess(res, rows.map(mapRow));
});

router.post(
  '/',
  ...adminGuard,
  validate({ body: createCategorySchema }),
  async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof createCategorySchema>;
    const [result] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO browse_categories (title, subtitle, icon, link_url, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [body.title, body.subtitle, body.icon, body.linkUrl, body.displayOrder, body.isActive ? 1 : 0],
    );
    const [rows] = await dbPool.query<CategoryRow[]>(
      'SELECT * FROM browse_categories WHERE id = ? LIMIT 1',
      [result.insertId],
    );
    sendSuccess(res, rows[0] ? mapRow(rows[0]) : null, {
      statusCode: 201,
      message: 'Category created',
    });
  },
);

router.put(
  '/:id',
  ...adminGuard,
  validate({ params: idParamSchema, body: updateCategorySchema }),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const body = req.body as z.infer<typeof updateCategorySchema>;
    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (body.title !== undefined) {
      fields.push('title = ?');
      values.push(body.title);
    }
    if (body.subtitle !== undefined) {
      fields.push('subtitle = ?');
      values.push(body.subtitle);
    }
    if (body.icon !== undefined) {
      fields.push('icon = ?');
      values.push(body.icon);
    }
    if (body.linkUrl !== undefined) {
      fields.push('link_url = ?');
      values.push(body.linkUrl);
    }
    if (body.displayOrder !== undefined) {
      fields.push('display_order = ?');
      values.push(body.displayOrder);
    }
    if (body.isActive !== undefined) {
      fields.push('is_active = ?');
      values.push(body.isActive ? 1 : 0);
    }

    values.push(id);
    const [result] = await dbPool.execute<ResultSetHeader>(
      `UPDATE browse_categories SET ${fields.join(', ')} WHERE id = ?`,
      values,
    );
    if (result.affectedRows === 0) throw AppError.notFound('Category not found');

    const [rows] = await dbPool.query<CategoryRow[]>(
      'SELECT * FROM browse_categories WHERE id = ? LIMIT 1',
      [id],
    );
    sendSuccess(res, rows[0] ? mapRow(rows[0]) : null, { message: 'Category updated' });
  },
);

router.patch(
  '/:id/toggle',
  ...adminGuard,
  validate({ params: idParamSchema, body: toggleSchema }),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { isActive } = req.body as { isActive: boolean };
    const [result] = await dbPool.execute<ResultSetHeader>(
      'UPDATE browse_categories SET is_active = ? WHERE id = ?',
      [isActive ? 1 : 0, id],
    );
    if (result.affectedRows === 0) throw AppError.notFound('Category not found');
    const [rows] = await dbPool.query<CategoryRow[]>(
      'SELECT * FROM browse_categories WHERE id = ? LIMIT 1',
      [id],
    );
    sendSuccess(res, rows[0] ? mapRow(rows[0]) : null, { message: 'Category status updated' });
  },
);

router.delete(
  '/:id',
  ...adminGuard,
  validate({ params: idParamSchema }),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const [result] = await dbPool.execute<ResultSetHeader>(
      'DELETE FROM browse_categories WHERE id = ?',
      [id],
    );
    if (result.affectedRows === 0) throw AppError.notFound('Category not found');
    sendSuccess(res, { id }, { message: 'Category deleted' });
  },
);

export const categoriesRoutes = router;
