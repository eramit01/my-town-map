'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Save, Settings } from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';

interface SiteSettings {
  companyName: string;
  tagline: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  officeHours: string;
  footerAbout: string | null;
  socialLinks: {
    instagram?: string;
    linkedin?: string;
    youtube?: string;
    facebook?: string;
  };
  seoDefaultTitle: string | null;
  seoDefaultDescription: string | null;
  ogImageUrl: string | null;
}

const DEFAULT_SETTINGS: SiteSettings = {
  companyName: 'MyTownMap Private Realty',
  tagline: 'Curated Luxury Residences & Commercial Landmarks',
  logoUrl: null,
  faviconUrl: null,
  phone: '+91 98200 12345',
  whatsappNumber: '919820012345',
  email: 'advisory@mytownmap.com',
  address: 'One BKC, Bandra Kurla Complex, Mumbai 400051',
  officeHours: 'Mon - Sun, 9:30 AM - 8:00 PM',
  footerAbout: '',
  socialLinks: { instagram: '', linkedin: '', youtube: '', facebook: '' },
  seoDefaultTitle: 'MyTownMap | Premier Luxury Homes & Commercial Real Estate',
  seoDefaultDescription:
    'Discover verified luxury residences, waterfront villas, residential plots, and commercial spaces.',
  ogImageUrl: '/images/hero-real-estate.jpg',
};

export function SettingsManager() {
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<SiteSettings>('/cms/settings', { method: 'GET', cache: 'no-store' })
      .then((data) => setForm({ ...DEFAULT_SETTINGS, ...data }))
      .catch(() => undefined);
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const saved = await apiRequest<SiteSettings>('/cms/settings', {
        method: 'PUT',
        body: form,
      });
      setForm(saved);
      setFeedback('Company settings & global SEO saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Company Settings &amp; Global SEO
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Manage brand identity, advisory contact details, WhatsApp desk, socials, and default SEO
            metadata.
          </p>
        </div>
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

      <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Company Profile &amp; Contact</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Company Name *
              </label>
              <input
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tagline *</label>
              <input
                required
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                WhatsApp Number *
              </label>
              <input
                required
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Office Hours *
              </label>
              <input
                required
                value={form.officeHours}
                onChange={(e) => setForm({ ...form, officeHours: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Office Address *
              </label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Footer Positioning Statement
              </label>
              <textarea
                rows={2}
                value={form.footerAbout ?? ''}
                onChange={(e) => setForm({ ...form, footerAbout: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Global SEO &amp; Open Graph</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Default Page Title
              </label>
              <input
                value={form.seoDefaultTitle ?? ''}
                onChange={(e) => setForm({ ...form, seoDefaultTitle: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Default Meta Description
              </label>
              <textarea
                rows={2}
                value={form.seoDefaultDescription ?? ''}
                onChange={(e) => setForm({ ...form, seoDefaultDescription: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Open Graph Share Image URL
              </label>
              <input
                value={form.ogImageUrl ?? ''}
                onChange={(e) => setForm({ ...form, ogImageUrl: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#142B45] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0D1D30] disabled:opacity-50"
          >
            <Save className="h-4 w-4 text-[#C5A46D]" />
            <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
