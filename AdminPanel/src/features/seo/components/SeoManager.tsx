'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Globe, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

interface SeoRedirect {
  id: number;
  sourcePath: string;
  targetPath: string;
  statusCode: number;
  isActive: boolean;
  hits: number;
  createdAt: string;
}

export function SeoManager() {
  const [redirects, setRedirects] = useState<SeoRedirect[]>([]);
  const [sourcePath, setSourcePath] = useState('');
  const [targetPath, setTargetPath] = useState('');
  const [statusCode, setStatusCode] = useState(301);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadRedirects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await apiRequest<SeoRedirect[]>('/seo/redirects', {
        method: 'GET',
        cache: 'no-store',
      });
      setRedirects(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load redirects');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRedirects();
  }, [loadRedirects]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleAddRedirect = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/seo/redirects', {
        method: 'POST',
        body: {
          sourcePath: sourcePath.trim(),
          targetPath: targetPath.trim(),
          statusCode,
          isActive: true,
        },
      });
      setSourcePath('');
      setTargetPath('');
      notify('SEO redirect rule created.');
      await loadRedirects();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create redirect');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              SEO &amp; 301 Redirects Manager
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Preserve search equity with 301/302 URL redirects and jump directly to global, page, and property SEO settings.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadRedirects()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* SEO Surface Links */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Global Meta & Analytics',
            desc: 'Default SEO title, meta description, GA4, Meta Pixel, Search Console.',
            href: '/settings',
            cta: 'Open Settings',
          },
          {
            title: 'Property SEO & Canonical URLs',
            desc: 'Per-listing meta title, description, canonical URL & OG sharing image.',
            href: '/properties',
            cta: 'Manage Properties',
          },
          {
            title: 'Blog & Static Page SEO',
            desc: 'Optimize journal articles, About, Services, and legal pages.',
            href: '/cms',
            cta: 'Open CMS',
          },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-slate-900">{card.title}</h2>
            <p className="mt-1 text-xs text-slate-500">{card.desc}</p>
            <Link
              href={card.href}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#142B45] hover:underline"
            >
              {card.cta} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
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

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleAddRedirect(e)}
          className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4"
        >
          <h2 className="text-sm font-bold text-slate-900">Add 301 / 302 Redirect</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Source Path *</label>
            <input
              required
              value={sourcePath}
              onChange={(e) => setSourcePath(e.target.value)}
              placeholder="/old-bandra-penthouse"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Target Path / URL *</label>
            <input
              required
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              placeholder="/properties/imperial-bandra-penthouse"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">HTTP Status</label>
            <select
              value={statusCode}
              onChange={(e) => setStatusCode(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
            >
              <option value={301}>301 Permanent Redirect</option>
              <option value={302}>302 Temporary Redirect</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4 text-[#C5A46D]" />
            Save Redirect Rule
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-8">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {redirects.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    No active redirect rules yet.
                  </td>
                </tr>
              ) : (
                redirects.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono text-slate-900">{r.sourcePath}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{r.targetPath}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold">
                        {r.statusCode}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/seo/redirects/${r.id}`, { method: 'DELETE' });
                          setRedirects((prev) => prev.filter((item) => item.id !== r.id));
                          notify('Redirect deleted.');
                        }}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
