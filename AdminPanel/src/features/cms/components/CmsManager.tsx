'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

interface HomepageSection {
  id: number;
  sectionKey: string;
  title: string;
  subtitle: string | null;
  eyebrow: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  isEnabled: boolean;
  displayOrder: number;
}

interface BlogPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage?: string;
  authorName?: string;
  status: 'draft' | 'published';
  seoTitle?: string | null;
  seoDescription?: string | null;
  publishedAt: string;
}

interface CmsPage {
  slug: string;
  title: string;
  content: string;
  seoTitle: string | null;
  seoDescription: string | null;
}

interface Testimonial {
  id: number;
  clientName: string;
  clientRole: string;
  location: string | null;
  rating: number;
  quote: string;
}

const STATIC_PAGE_SLUGS = [
  { slug: 'about', label: 'About Us (/about)' },
  { slug: 'services', label: 'Advisory Services (/services)' },
  { slug: 'privacy-policy', label: 'Privacy Policy (/privacy-policy)' },
  { slug: 'terms-and-conditions', label: 'Terms & Conditions (/terms-and-conditions)' },
] as const;

export function CmsManager() {
  const [tab, setTab] = useState<'sections' | 'blog' | 'pages' | 'testimonials'>('sections');
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Blog create / edit form
  const [editingBlogId, setEditingBlogId] = useState<number | null>(null);
  const [bTitle, setBTitle] = useState('');
  const [bCategory, setBCategory] = useState('Market Report');
  const [bAuthor, setBAuthor] = useState('MyTownMap Research Desk');
  const [bCover, setBCover] = useState('/images/hero-real-estate.jpg');
  const [bStatus, setBStatus] = useState<'draft' | 'published'>('published');
  const [bExcerpt, setBExcerpt] = useState('');
  const [bContent, setBContent] = useState('');
  const [bSeoTitle, setBSeoTitle] = useState('');
  const [bSeoDesc, setBSeoDesc] = useState('');

  // Static page editor
  const [activePageSlug, setActivePageSlug] = useState<string>('about');
  const [pTitle, setPTitle] = useState('');
  const [pContent, setPContent] = useState('');
  const [pSeoTitle, setPSeoTitle] = useState('');
  const [pSeoDesc, setPSeoDesc] = useState('');

  // Testimonial form
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('Homebuyer');
  const [tLocation, setTLocation] = useState('Bandra West');
  const [tQuote, setTQuote] = useState('');

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [s, b, p, t] = await Promise.all([
        apiRequest<HomepageSection[]>('/cms/sections', { method: 'GET', cache: 'no-store' }),
        apiRequest<BlogPost[]>('/cms/blog/admin', { method: 'GET', cache: 'no-store' }),
        apiRequest<CmsPage[]>('/cms/pages', { method: 'GET', cache: 'no-store' }),
        apiRequest<Testimonial[]>('/cms/testimonials/admin', { method: 'GET', cache: 'no-store' }),
      ]);
      setSections(s);
      setPosts(b);
      setPages(p);
      setTestimonials(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load CMS content');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const found = pages.find((p) => p.slug === activePageSlug);
    setPTitle(found?.title ?? '');
    setPContent(found?.content ?? '');
    setPSeoTitle(found?.seoTitle ?? '');
    setPSeoDesc(found?.seoDescription ?? '');
  }, [activePageSlug, pages]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleSaveSection = async (sec: HomepageSection) => {
    setError(null);
    try {
      await apiRequest(`/cms/sections/${sec.sectionKey}`, {
        method: 'PUT',
        body: {
          title: sec.title,
          subtitle: sec.subtitle,
          eyebrow: sec.eyebrow,
          ctaLabel: sec.ctaLabel,
          ctaUrl: sec.ctaUrl,
          isEnabled: sec.isEnabled,
          displayOrder: sec.displayOrder,
        },
      });
      notify(`Saved homepage section "${sec.sectionKey}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save section');
    }
  };

  const resetBlogForm = () => {
    setEditingBlogId(null);
    setBTitle('');
    setBCategory('Market Report');
    setBAuthor('MyTownMap Research Desk');
    setBCover('/images/hero-real-estate.jpg');
    setBStatus('published');
    setBExcerpt('');
    setBContent('');
    setBSeoTitle('');
    setBSeoDesc('');
  };

  const handleSaveBlog = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        title: bTitle.trim(),
        category: bCategory.trim(),
        authorName: bAuthor.trim() || 'MyTownMap Research Desk',
        coverImage: bCover.trim() || '/images/hero-real-estate.jpg',
        excerpt: bExcerpt.trim(),
        content: bContent.trim(),
        status: bStatus,
        seoTitle: bSeoTitle.trim() || null,
        seoDescription: bSeoDesc.trim() || null,
      };
      if (editingBlogId) {
        await apiRequest(`/cms/blog/${editingBlogId}`, { method: 'PUT', body: payload });
        notify('Blog article updated.');
      } else {
        await apiRequest('/cms/blog', { method: 'POST', body: payload });
        notify('Blog article saved.');
      }
      resetBlogForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save article');
    }
  };

  const handleSavePage = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest(`/cms/pages/${activePageSlug}`, {
        method: 'PUT',
        body: {
          title: pTitle.trim(),
          content: pContent.trim(),
          seoTitle: pSeoTitle.trim() || null,
          seoDescription: pSeoDesc.trim() || null,
        },
      });
      notify(`Updated "/${activePageSlug}" content.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save page');
    }
  };

  const handleAddTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/cms/testimonials', {
        method: 'POST',
        body: {
          clientName: tName.trim(),
          clientRole: tRole.trim(),
          location: tLocation.trim() || null,
          rating: 5,
          quote: tQuote.trim(),
          isActive: true,
        },
      });
      setTName('');
      setTQuote('');
      notify('Testimonial added.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add testimonial');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Website CMS, Homepage Sections &amp; Blog
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Enable/disable homepage sections, manage static pages, publish journal insights, and curate testimonials.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'sections', label: `Homepage Sections (${sections.length})` },
          { id: 'blog', label: `Blog Journal (${posts.length})` },
          { id: 'pages', label: 'Static Pages & Legal' },
          { id: 'testimonials', label: `Testimonials (${testimonials.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={cn(
              'rounded-lg px-4 py-2 text-xs font-semibold',
              tab === t.id ? 'bg-[#142B45] text-white' : 'bg-white text-slate-600 hover:bg-slate-100',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'sections' && (
        <div className="space-y-3">
          {sections.map((sec) => (
            <div
              key={sec.sectionKey}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                    {sec.sectionKey}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.sectionKey === sec.sectionKey
                            ? { ...item, isEnabled: !item.isEnabled }
                            : item,
                        ),
                      )
                    }
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                      sec.isEnabled
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600',
                    )}
                  >
                    {sec.isEnabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {sec.isEnabled ? 'Visible on Homepage' : 'Hidden'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSaveSection(sec)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#142B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D1D30]"
                >
                  <Save className="h-3.5 w-3.5 text-[#C5A46D]" /> Save Section
                </button>
              </div>
              <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Eyebrow</label>
                  <input
                    value={sec.eyebrow ?? ''}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.sectionKey === sec.sectionKey
                            ? { ...item, eyebrow: e.target.value }
                            : item,
                        ),
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Section Title</label>
                  <input
                    value={sec.title}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.sectionKey === sec.sectionKey
                            ? { ...item, title: e.target.value }
                            : item,
                        ),
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Subtitle</label>
                  <input
                    value={sec.subtitle ?? ''}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.sectionKey === sec.sectionKey
                            ? { ...item, subtitle: e.target.value }
                            : item,
                        ),
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">CTA Label</label>
                  <input
                    value={sec.ctaLabel ?? ''}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.sectionKey === sec.sectionKey
                            ? { ...item, ctaLabel: e.target.value }
                            : item,
                        ),
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'blog' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSaveBlog(e)}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingBlogId ? `Edit Article #${editingBlogId}` : 'Write New Article'}
              </h2>
              {editingBlogId && (
                <button
                  type="button"
                  onClick={resetBlogForm}
                  className="text-xs font-semibold text-slate-500 hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <input
              required
              minLength={5}
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Article Title *"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                value={bCategory}
                onChange={(e) => setBCategory(e.target.value)}
                placeholder="Category"
                className="h-9 rounded-xl border border-slate-300 px-3"
              />
              <select
                value={bStatus}
                onChange={(e) => setBStatus(e.target.value as 'draft' | 'published')}
                className="h-9 rounded-xl border border-slate-300 px-3"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={bAuthor}
                onChange={(e) => setBAuthor(e.target.value)}
                placeholder="Author Name"
                className="h-9 rounded-xl border border-slate-300 px-3"
              />
              <input
                value={bCover}
                onChange={(e) => setBCover(e.target.value)}
                placeholder="Cover Image URL"
                className="h-9 rounded-xl border border-slate-300 px-3"
              />
            </div>
            <textarea
              required
              minLength={10}
              rows={2}
              value={bExcerpt}
              onChange={(e) => setBExcerpt(e.target.value)}
              placeholder="Short summary / excerpt *"
              className="w-full rounded-xl border border-slate-300 p-3"
            />
            <textarea
              required
              minLength={20}
              rows={5}
              value={bContent}
              onChange={(e) => setBContent(e.target.value)}
              placeholder="Full article body *"
              className="w-full rounded-xl border border-slate-300 p-3"
            />
            <input
              value={bSeoTitle}
              onChange={(e) => setBSeoTitle(e.target.value)}
              placeholder="SEO Title (optional)"
              className="h-9 w-full rounded-xl border border-slate-300 px-3"
            />
            <input
              value={bSeoDesc}
              onChange={(e) => setBSeoDesc(e.target.value)}
              placeholder="Meta Description (optional)"
              className="h-9 w-full rounded-xl border border-slate-300 px-3"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D1D30]"
            >
              <Plus className="h-4 w-4 text-[#C5A46D]" />
              {editingBlogId ? 'Update Article' : 'Save Article'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                      {post.category}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase',
                        post.status === 'published'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800',
                      )}
                    >
                      {post.status}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">{post.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{post.excerpt}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBlogId(post.id);
                      setBTitle(post.title);
                      setBCategory(post.category);
                      setBAuthor(post.authorName ?? 'MyTownMap Research Desk');
                      setBCover(post.coverImage ?? '/images/hero-real-estate.jpg');
                      setBStatus(post.status === 'draft' ? 'draft' : 'published');
                      setBExcerpt(post.excerpt);
                      setBContent(post.content);
                      setBSeoTitle(post.seoTitle ?? '');
                      setBSeoDesc(post.seoDescription ?? '');
                    }}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/cms/blog/${post.id}`, { method: 'DELETE' });
                      notify('Article deleted.');
                      await loadAll();
                    }}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'pages' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {STATIC_PAGE_SLUGS.map((pg) => (
              <button
                key={pg.slug}
                type="button"
                onClick={() => setActivePageSlug(pg.slug)}
                className={cn(
                  'w-full rounded-xl border px-4 py-3 text-left text-xs font-semibold transition',
                  activePageSlug === pg.slug
                    ? 'border-[#142B45] bg-[#142B45] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                )}
              >
                {pg.label}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => void handleSavePage(e)}
            className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-8"
          >
            <h2 className="text-sm font-bold text-slate-900">
              Edit Page Content: <span className="font-mono text-[#142B45]">/{activePageSlug}</span>
            </h2>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Page Headline *</label>
              <input
                required
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="Page Title"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Page Content (Paragraphs separated by blank line) *
              </label>
              <textarea
                required
                rows={8}
                value={pContent}
                onChange={(e) => setPContent(e.target.value)}
                placeholder="Write page copy displayed dynamically on the public page..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={pSeoTitle}
                onChange={(e) => setPSeoTitle(e.target.value)}
                placeholder="SEO Meta Title"
                className="h-9 rounded-xl border border-slate-300 px-3"
              />
              <input
                value={pSeoDesc}
                onChange={(e) => setPSeoDesc(e.target.value)}
                placeholder="SEO Meta Description"
                className="h-9 rounded-xl border border-slate-300 px-3"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 text-xs font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5 text-[#C5A46D]" /> Save Page Content
            </button>
          </form>
        </div>
      )}

      {tab === 'testimonials' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleAddTestimonial(e)}
            className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
          >
            <h2 className="text-sm font-bold text-slate-900">Add Client Testimonial</h2>
            <input
              required
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="Client Name *"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                value={tRole}
                onChange={(e) => setTRole(e.target.value)}
                placeholder="Role (e.g. Homebuyer)"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                value={tLocation}
                onChange={(e) => setTLocation(e.target.value)}
                placeholder="Locality"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <textarea
              required
              minLength={10}
              rows={3}
              value={tQuote}
              onChange={(e) => setTQuote(e.target.value)}
              placeholder="Client testimonial quote *"
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4 text-[#C5A46D]" />
              Add Testimonial
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{t.clientName}</p>
                  <p className="text-[11px] text-slate-500">
                    {t.clientRole} {t.location ? `• ${t.location}` : ''}
                  </p>
                  <p className="mt-2 text-xs text-slate-600">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/cms/testimonials/${t.id}`, { method: 'DELETE' });
                    notify('Testimonial deleted.');
                    await loadAll();
                  }}
                  className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
