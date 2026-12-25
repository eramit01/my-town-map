import { Router, type Request, type Response } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbPool } from '../../config/database.js';
import { requireAuth } from '../../shared/middlewares/auth.js';
import { requirePermission } from '../../shared/middlewares/permissions.js';
import { validate } from '../../shared/middlewares/validate.js';
import { recordAuditLog } from '../../shared/services/audit.service.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import {
  cmsService,
  createTestimonialSchema,
  updateSettingsSchema,
  upsertBlogSchema,
  upsertPageSchema,
} from './cms.service.js';

const router = Router();
const cmsGuard = [requireAuth, requirePermission('cms:manage')] as const;
const settingsGuard = [requireAuth, requirePermission('settings:manage')] as const;
const idParam = z.object({ id: z.coerce.number().int().positive() });

const updateSectionSchema = z.object({
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().max(320).nullable().optional(),
  eyebrow: z.string().trim().max(100).nullable().optional(),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaUrl: z.string().trim().max(300).nullable().optional(),
  isEnabled: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(100).default(0),
});

// Homepage Sections Control
router.get('/sections', async (_req: Request, res: Response) => {
  const [rows] = await dbPool.query<RowDataPacket[]>(
    'SELECT * FROM homepage_sections ORDER BY display_order ASC, id ASC',
  );
  sendSuccess(
    res,
    rows.map((r) => ({
      id: Number(r.id),
      sectionKey: String(r.section_key),
      title: String(r.title),
      subtitle: r.subtitle ? String(r.subtitle) : null,
      eyebrow: r.eyebrow ? String(r.eyebrow) : null,
      ctaLabel: r.cta_label ? String(r.cta_label) : null,
      ctaUrl: r.cta_url ? String(r.cta_url) : null,
      isEnabled: Boolean(r.is_enabled),
      displayOrder: Number(r.display_order),
    })),
  );
});

router.put(
  '/sections/:key',
  ...cmsGuard,
  validate({ body: updateSectionSchema }),
  async (req: Request, res: Response) => {
    const key = String(req.params.key ?? '');
    const b = req.body as z.infer<typeof updateSectionSchema>;
    await dbPool.execute(
      `UPDATE homepage_sections
       SET title = ?, subtitle = ?, eyebrow = ?, cta_label = ?, cta_url = ?, is_enabled = ?, display_order = ?
       WHERE section_key = ?`,
      [
        b.title,
        b.subtitle ?? null,
        b.eyebrow ?? null,
        b.ctaLabel ?? null,
        b.ctaUrl ?? null,
        b.isEnabled ? 1 : 0,
        b.displayOrder,
        key,
      ],
    );
    await recordAuditLog({
      actor: req.user,
      module: 'cms',
      action: 'update_section',
      entityType: 'homepage_section',
      entityId: key,
      summary: `Updated homepage section "${key}" (${b.isEnabled ? 'enabled' : 'hidden'})`,
      ipAddress: req.ip,
    });
    sendSuccess(res, { sectionKey: key, ...b }, { message: 'Homepage section updated' });
  },
);

// Testimonials
router.get('/testimonials', async (_req: Request, res: Response) => {
  sendSuccess(res, await cmsService.listTestimonials(true));
});
router.get('/testimonials/admin', ...cmsGuard, async (_req: Request, res: Response) => {
  sendSuccess(res, await cmsService.listTestimonials(false));
});
router.post(
  '/testimonials',
  ...cmsGuard,
  validate({ body: createTestimonialSchema }),
  async (req: Request, res: Response) => {
    const created = await cmsService.createTestimonial(req.body);
    sendSuccess(res, created, { statusCode: 201, message: 'Testimonial created' });
  },
);
router.delete(
  '/testimonials/:id',
  ...cmsGuard,
  validate({ params: idParam }),
  async (req: Request, res: Response) => {
    await cmsService.deleteTestimonial(Number(req.params.id));
    sendSuccess(res, { id: Number(req.params.id) }, { message: 'Testimonial deleted' });
  },
);

// Blog
router.get('/blog', async (_req: Request, res: Response) => {
  sendSuccess(res, await cmsService.listBlog(true));
});
router.get('/blog/admin', ...cmsGuard, async (_req: Request, res: Response) => {
  sendSuccess(res, await cmsService.listBlog(false));
});
router.get('/blog/:slug', async (req: Request, res: Response) => {
  sendSuccess(res, await cmsService.getBlogBySlug(String(req.params.slug ?? '')));
});
router.post(
  '/blog',
  ...cmsGuard,
  validate({ body: upsertBlogSchema }),
  async (req: Request, res: Response) => {
    const created = await cmsService.createBlog(req.body);
    await recordAuditLog({
      actor: req.user,
      module: 'cms',
      action: 'create_blog',
      entityType: 'blog_post',
      entityId: created.id,
      summary: `Published article "${created.title}"`,
      ipAddress: req.ip,
    });
    sendSuccess(res, created, { statusCode: 201, message: 'Article saved' });
  },
);
router.put(
  '/blog/:id',
  ...cmsGuard,
  validate({ params: idParam, body: upsertBlogSchema }),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const b = req.body as z.infer<typeof upsertBlogSchema>;
    await dbPool.execute(
      `UPDATE blog_posts
       SET title = ?, excerpt = ?, content = ?, category = ?, cover_image = ?, author_name = ?,
           status = ?, seo_title = ?, seo_description = ?
       WHERE id = ?`,
      [
        b.title,
        b.excerpt,
        b.content,
        b.category,
        b.coverImage ?? '/images/hero-real-estate.jpg',
        b.authorName,
        b.status,
        b.seoTitle ?? null,
        b.seoDescription ?? null,
        id,
      ],
    );
    sendSuccess(res, { id, ...b }, { message: 'Article updated' });
  },
);
router.delete(
  '/blog/:id',
  ...cmsGuard,
  validate({ params: idParam }),
  async (req: Request, res: Response) => {
    await cmsService.deleteBlog(Number(req.params.id));
    sendSuccess(res, { id: Number(req.params.id) }, { message: 'Article deleted' });
  },
);

// CMS Static Pages & FAQs
router.get('/pages', async (_req: Request, res: Response) => {
  sendSuccess(res, await cmsService.listPages());
});
router.get('/pages/:slug', async (req: Request, res: Response) => {
  const slug = String(req.params.slug ?? '');
  const pages = await cmsService.listPages();
  const page = pages.find((p) => p.slug === slug) ?? null;
  sendSuccess(res, page);
});
router.put(
  '/pages/:slug',
  ...cmsGuard,
  validate({ body: upsertPageSchema }),
  async (req: Request, res: Response) => {
    const saved = await cmsService.upsertPage(String(req.params.slug ?? ''), req.body);
    sendSuccess(res, saved, { message: 'Page updated' });
  },
);

// Site Settings & SEO
router.get('/settings', async (_req: Request, res: Response) => {
  sendSuccess(res, await cmsService.getSettings());
});
router.put(
  '/settings',
  ...settingsGuard,
  validate({ body: updateSettingsSchema }),
  async (req: Request, res: Response) => {
    const saved = await cmsService.updateSettings(req.body);
    await recordAuditLog({
      actor: req.user,
      module: 'settings',
      action: 'update',
      summary: 'Updated global website settings & SEO defaults',
      ipAddress: req.ip,
    });
    sendSuccess(res, saved, { message: 'Settings updated' });
  },
);

export const cmsRoutes = router;
