import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { dbPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';

export const createTestimonialSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  clientRole: z.string().trim().min(2).max(140),
  location: z.string().trim().max(100).nullable().optional(),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  quote: z.string().trim().min(10).max(1200),
  isActive: z.boolean().default(true),
});

export const upsertBlogSchema = z.object({
  title: z.string().trim().min(5).max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .max(220)
    .optional(),
  excerpt: z.string().trim().min(10).max(400),
  content: z.string().trim().min(20),
  category: z.string().trim().min(2).max(80).default('Market Report'),
  coverImage: z.string().trim().max(500).nullable().optional(),
  authorName: z.string().trim().min(2).max(120).default('MyTownMap Editorial'),
  status: z.enum(['draft', 'published']).default('published'),
  seoTitle: z.string().trim().max(180).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
});

export const upsertPageSchema = z.object({
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().max(320).nullable().optional(),
  content: z.string().trim().min(5),
  faqs: z
    .array(z.object({ question: z.string().trim().min(3), answer: z.string().trim().min(3) }))
    .optional(),
  seoTitle: z.string().trim().max(180).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  canonicalUrl: z.string().trim().max(300).nullable().optional(),
  robotsIndex: z.boolean().default(true),
});

export const updateSettingsSchema = z.object({
  companyName: z.string().trim().min(2).max(140),
  tagline: z.string().trim().min(2).max(240),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  faviconUrl: z.string().trim().max(500).nullable().optional(),
  phone: z.string().trim().min(5).max(40),
  whatsappNumber: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(180),
  address: z.string().trim().min(5).max(300),
  officeHours: z.string().trim().min(3).max(120),
  footerAbout: z.string().trim().max(1000).nullable().optional(),
  socialLinks: z.object({
    instagram: z.string().trim().max(300).optional(),
    linkedin: z.string().trim().max(300).optional(),
    youtube: z.string().trim().max(300).optional(),
    facebook: z.string().trim().max(300).optional(),
  }),
  seoDefaultTitle: z.string().trim().max(180).nullable().optional(),
  seoDefaultDescription: z.string().trim().max(320).nullable().optional(),
  ogImageUrl: z.string().trim().max(500).nullable().optional(),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const cmsService = {
  async listTestimonials(activeOnly: boolean) {
    const where = activeOnly ? 'WHERE is_active = 1' : '';
    const [rows] = await dbPool.query<RowDataPacket[]>(
      `SELECT id, client_name, client_role, location, rating, quote, avatar_url, is_active, display_order
       FROM testimonials ${where} ORDER BY display_order ASC, id DESC`,
    );
    return rows.map((r) => ({
      id: Number(r.id),
      clientName: String(r.client_name),
      clientRole: String(r.client_role),
      location: r.location ? String(r.location) : null,
      rating: Number(r.rating),
      quote: String(r.quote),
      isActive: Boolean(r.is_active),
    }));
  },

  async createTestimonial(input: z.infer<typeof createTestimonialSchema>) {
    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO testimonials (client_name, client_role, location, rating, quote, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.clientName,
        input.clientRole,
        input.location ?? null,
        input.rating,
        input.quote,
        input.isActive ? 1 : 0,
      ],
    );
    return { id: res.insertId, ...input };
  },

  async deleteTestimonial(id: number) {
    const [res] = await dbPool.execute<ResultSetHeader>('DELETE FROM testimonials WHERE id = ?', [
      id,
    ]);
    if (res.affectedRows === 0) throw AppError.notFound('Testimonial not found');
  },

  async listBlog(publishedOnly: boolean) {
    const where = publishedOnly ? "WHERE status = 'published'" : '';
    const [rows] = await dbPool.query<RowDataPacket[]>(
      `SELECT id, slug, title, excerpt, content, category, cover_image, author_name, status,
              published_at, seo_title, seo_description, created_at
       FROM blog_posts ${where} ORDER BY COALESCE(published_at, created_at) DESC`,
    );
    return rows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      title: String(r.title),
      excerpt: String(r.excerpt),
      content: String(r.content),
      category: String(r.category),
      coverImage: r.cover_image ? String(r.cover_image) : '/images/hero-real-estate.jpg',
      authorName: String(r.author_name),
      status: String(r.status),
      publishedAt: r.published_at
        ? new Date(r.published_at as string | Date).toISOString()
        : new Date(r.created_at as string | Date).toISOString(),
      seoTitle: r.seo_title ? String(r.seo_title) : null,
      seoDescription: r.seo_description ? String(r.seo_description) : null,
    }));
  },

  async getBlogBySlug(slug: string) {
    const [rows] = await dbPool.query<RowDataPacket[]>(
      `SELECT id, slug, title, excerpt, content, category, cover_image, author_name, status,
              published_at, seo_title, seo_description, created_at
       FROM blog_posts WHERE slug = ? LIMIT 1`,
      [slug],
    );
    const r = rows[0];
    if (!r) throw AppError.notFound('Article not found');
    return {
      id: Number(r.id),
      slug: String(r.slug),
      title: String(r.title),
      excerpt: String(r.excerpt),
      content: String(r.content),
      category: String(r.category),
      coverImage: r.cover_image ? String(r.cover_image) : '/images/hero-real-estate.jpg',
      authorName: String(r.author_name),
      status: String(r.status),
      publishedAt: r.published_at
        ? new Date(r.published_at as string | Date).toISOString()
        : new Date(r.created_at as string | Date).toISOString(),
      seoTitle: r.seo_title ? String(r.seo_title) : null,
      seoDescription: r.seo_description ? String(r.seo_description) : null,
    };
  },

  async createBlog(input: z.infer<typeof upsertBlogSchema>) {
    const slug = input.slug?.trim() || slugify(input.title);
    const publishedAt =
      input.status === 'published' ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;

    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO blog_posts
        (slug, title, excerpt, content, category, cover_image, author_name, status, published_at, seo_title, seo_description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        input.title,
        input.excerpt,
        input.content,
        input.category,
        input.coverImage ?? '/images/hero-real-estate.jpg',
        input.authorName,
        input.status,
        publishedAt,
        input.seoTitle ?? null,
        input.seoDescription ?? null,
      ],
    );
    return { id: res.insertId, slug, ...input };
  },

  async deleteBlog(id: number) {
    const [res] = await dbPool.execute<ResultSetHeader>('DELETE FROM blog_posts WHERE id = ?', [id]);
    if (res.affectedRows === 0) throw AppError.notFound('Blog post not found');
  },

  async listPages() {
    const [rows] = await dbPool.query<RowDataPacket[]>(
      `SELECT id, slug, title, subtitle, content, faqs_json, seo_title, seo_description, canonical_url, robots_index, updated_at
       FROM cms_pages ORDER BY slug ASC`,
    );
    return rows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      title: String(r.title),
      subtitle: r.subtitle ? String(r.subtitle) : null,
      content: String(r.content),
      faqs: parseJson<{ question: string; answer: string }[]>(r.faqs_json, []),
      seoTitle: r.seo_title ? String(r.seo_title) : null,
      seoDescription: r.seo_description ? String(r.seo_description) : null,
      canonicalUrl: r.canonical_url ? String(r.canonical_url) : null,
      robotsIndex: Boolean(r.robots_index),
    }));
  },

  async upsertPage(slug: string, input: z.infer<typeof upsertPageSchema>) {
    await dbPool.execute(
      `INSERT INTO cms_pages (slug, title, subtitle, content, faqs_json, seo_title, seo_description, canonical_url, robots_index)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title),
         subtitle = VALUES(subtitle),
         content = VALUES(content),
         faqs_json = VALUES(faqs_json),
         seo_title = VALUES(seo_title),
         seo_description = VALUES(seo_description),
         canonical_url = VALUES(canonical_url),
         robots_index = VALUES(robots_index)`,
      [
        slug,
        input.title,
        input.subtitle ?? null,
        input.content,
        JSON.stringify(input.faqs ?? []),
        input.seoTitle ?? null,
        input.seoDescription ?? null,
        input.canonicalUrl ?? null,
        input.robotsIndex ? 1 : 0,
      ],
    );
    return { slug, ...input };
  },

  async getSettings() {
    const [rows] = await dbPool.query<RowDataPacket[]>(
      'SELECT * FROM site_settings WHERE id = 1 LIMIT 1',
    );
    const r = rows[0];
    if (!r) {
      return {
        companyName: 'MyTownMap Private Realty',
        tagline: 'Curated Luxury Residences & Commercial Landmarks',
        logoUrl: null,
        faviconUrl: null,
        phone: '+91 98200 12345',
        whatsappNumber: '919820012345',
        email: 'advisory@mytownmap.com',
        address: 'One BKC, Bandra Kurla Complex, Mumbai 400051',
        officeHours: 'Mon - Sun, 9:30 AM - 8:00 PM',
        footerAbout:
          'A curated real estate advisory platform connecting buyers, investors, and tenants with verified properties.',
        socialLinks: {
          instagram: 'https://instagram.com',
          linkedin: 'https://linkedin.com',
          youtube: 'https://youtube.com',
          facebook: 'https://facebook.com',
        },
        seoDefaultTitle: 'MyTownMap | Premier Luxury Homes & Commercial Real Estate',
        seoDefaultDescription:
          'Discover verified luxury residences, waterfront villas, residential plots, and commercial spaces.',
        ogImageUrl: '/images/hero-real-estate.jpg',
      };
    }

    return {
      companyName: String(r.company_name),
      tagline: String(r.tagline),
      logoUrl: r.logo_url ? String(r.logo_url) : null,
      faviconUrl: r.favicon_url ? String(r.favicon_url) : null,
      phone: String(r.phone),
      whatsappNumber: String(r.whatsapp_number),
      email: String(r.email),
      address: String(r.address),
      officeHours: String(r.office_hours),
      footerAbout: r.footer_about ? String(r.footer_about) : null,
      socialLinks: parseJson<Record<string, string>>(r.social_links_json, {}),
      seoDefaultTitle: r.seo_default_title ? String(r.seo_default_title) : null,
      seoDefaultDescription: r.seo_default_description ? String(r.seo_default_description) : null,
      ogImageUrl: r.og_image_url ? String(r.og_image_url) : null,
    };
  },

  async updateSettings(input: z.infer<typeof updateSettingsSchema>) {
    await dbPool.execute(
      `INSERT INTO site_settings
        (id, company_name, tagline, logo_url, favicon_url, phone, whatsapp_number, email, address,
         office_hours, footer_about, social_links_json, seo_default_title, seo_default_description, og_image_url)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         company_name = VALUES(company_name),
         tagline = VALUES(tagline),
         logo_url = VALUES(logo_url),
         favicon_url = VALUES(favicon_url),
         phone = VALUES(phone),
         whatsapp_number = VALUES(whatsapp_number),
         email = VALUES(email),
         address = VALUES(address),
         office_hours = VALUES(office_hours),
         footer_about = VALUES(footer_about),
         social_links_json = VALUES(social_links_json),
         seo_default_title = VALUES(seo_default_title),
         seo_default_description = VALUES(seo_default_description),
         og_image_url = VALUES(og_image_url)`,
      [
        input.companyName,
        input.tagline,
        input.logoUrl ?? null,
        input.faviconUrl ?? null,
        input.phone,
        input.whatsappNumber,
        input.email,
        input.address,
        input.officeHours,
        input.footerAbout ?? null,
        JSON.stringify(input.socialLinks),
        input.seoDefaultTitle ?? null,
        input.seoDefaultDescription ?? null,
        input.ogImageUrl ?? null,
      ],
    );
    return this.getSettings();
  },
};
