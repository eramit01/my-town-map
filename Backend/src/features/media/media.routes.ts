import fs from 'node:fs/promises';
import path from 'node:path';
import { Router, type Request, type Response } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbPool } from '../../config/database.js';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { validate } from '../../shared/middlewares/validate.js';
import { recordAuditLog } from '../../shared/services/audit.service.js';
import { getPublicUploadUrl, imageUpload } from '../../shared/services/storage.service.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';

interface MediaRow extends RowDataPacket {
  id: number;
  filename: string;
  original_name: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  folder: string;
  alt_text: string | null;
  uploaded_by: number | null;
  created_at: Date | string;
}

const idParam = z.object({ id: z.coerce.number().int().positive() });
const updateAltSchema = z.object({
  altText: z.string().trim().max(200).nullable(),
  folder: z.string().trim().min(1).max(60).optional(),
});

const router = Router();
const guard = [requireAuth, requirePermission('media:manage')] as const;

router.get('/', ...guard, async (req: Request, res: Response) => {
  const folder = typeof req.query.folder === 'string' && req.query.folder !== 'all' ? req.query.folder : undefined;
  const where = folder ? 'WHERE folder = ?' : '';
  const params = folder ? [folder] : [];

  const [rows] = await dbPool.query<MediaRow[]>(
    `SELECT * FROM media_library ${where} ORDER BY created_at DESC LIMIT 200`,
    params,
  );

  sendSuccess(
    res,
    rows.map((r) => ({
      id: r.id,
      filename: r.filename,
      originalName: r.original_name,
      url: r.url,
      mimeType: r.mime_type,
      sizeBytes: r.size_bytes,
      folder: r.folder,
      altText: r.alt_text,
      createdAt:
        r.created_at instanceof Date ? r.created_at.toISOString() : new Date(r.created_at).toISOString(),
    })),
  );
});

router.post('/upload', ...guard, imageUpload.array('files', 12), async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) {
    throw AppError.badRequest('Please select at least one image file to upload');
  }
  const folder =
    typeof req.body?.folder === 'string' && req.body.folder.trim()
      ? req.body.folder.trim().slice(0, 60)
      : 'general';

  const inserted = [];
  for (const file of files) {
    const url = getPublicUploadUrl(file.filename);
    const [result] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO media_library (filename, original_name, url, mime_type, size_bytes, folder, alt_text, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [file.filename, file.originalname, url, file.mimetype, file.size, folder, file.originalname, req.user?.id ?? null],
    );
    inserted.push({
      id: result.insertId,
      filename: file.filename,
      originalName: file.originalname,
      url,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      folder,
      altText: file.originalname,
    });
  }

  await recordAuditLog({
    actor: req.user,
    module: 'media',
    action: 'upload',
    summary: `Uploaded ${inserted.length} file(s) to "${folder}"`,
    ipAddress: req.ip,
  });

  sendSuccess(res, inserted, { statusCode: 201, message: `${inserted.length} file(s) uploaded` });
});

router.patch(
  '/:id',
  ...guard,
  validate({ params: idParam, body: updateAltSchema }),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { altText, folder } = req.body as z.infer<typeof updateAltSchema>;
    const [resUpdate] = await dbPool.execute<ResultSetHeader>(
      folder
        ? 'UPDATE media_library SET alt_text = ?, folder = ? WHERE id = ?'
        : 'UPDATE media_library SET alt_text = ? WHERE id = ?',
      folder ? [altText, folder, id] : [altText, id],
    );
    if (resUpdate.affectedRows === 0) throw AppError.notFound('Media file not found');
    sendSuccess(res, { id, altText, folder }, { message: 'Media metadata updated' });
  },
);

router.delete('/:id', ...guard, validate({ params: idParam }), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const [rows] = await dbPool.query<MediaRow[]>('SELECT * FROM media_library WHERE id = ? LIMIT 1', [id]);
  const media = rows[0];
  if (!media) throw AppError.notFound('Media file not found');

  // Edge-case protection: prevent accidental deletion of media used by published properties
  const [inUse] = await dbPool.query<RowDataPacket[]>(
    `SELECT pm.id FROM property_media pm
     INNER JOIN properties p ON p.id = pm.property_id
     WHERE pm.url = ? AND p.status = 'active' AND p.deleted_at IS NULL
     LIMIT 1`,
    [media.url],
  );
  if (inUse.length > 0) {
    throw AppError.conflict('This image is currently used by a published property. Unlink it before deleting.');
  }

  await dbPool.execute('DELETE FROM media_library WHERE id = ?', [id]);
  const diskPath = path.resolve(env.UPLOAD_DIR, media.filename);
  await fs.unlink(diskPath).catch(() => undefined);

  await recordAuditLog({
    actor: req.user,
    module: 'media',
    action: 'delete',
    entityType: 'media',
    entityId: id,
    summary: `Deleted media "${media.original_name}"`,
    ipAddress: req.ip,
  });

  sendSuccess(res, { id }, { message: 'Media deleted safely' });
});

export const mediaRoutes = router;
