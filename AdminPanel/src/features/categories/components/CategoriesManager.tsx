'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Grid2x2, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

const ICONS = [
  { key: 'building', label: 'City / Building' },
  { key: 'sparkles', label: 'Star / Best' },
  { key: 'trending', label: 'Investment / Growth' },
  { key: 'waves', label: 'Coastal / Mumbai' },
  { key: 'search', label: 'Search / Similar' },
  { key: 'clock', label: 'Recent Views' },
  { key: 'home', label: 'Homes / Villas' },
  { key: 'landmark', label: 'Luxury / Landmark' },
  { key: 'map_pin', label: 'Location Pin' },
] as const;

interface BrowseCategory {
  id: number;
  title: string;
  subtitle: string;
  icon: string;
  linkUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export function CategoriesManager() {
  const [items, setItems] = useState<BrowseCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BrowseCategory | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState('building');
  const [linkUrl, setLinkUrl] = useState('/properties');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await apiRequest<BrowseCategory[]>('/categories', {
        method: 'GET',
        cache: 'no-store',
      });
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load categories');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const openModal = (cat: BrowseCategory | null) => {
    setEditing(cat);
    if (cat) {
      setTitle(cat.title);
      setSubtitle(cat.subtitle);
      setIcon(cat.icon);
      setLinkUrl(cat.linkUrl);
      setDisplayOrder(String(cat.displayOrder));
      setIsActive(cat.isActive);
    } else {
      setTitle('');
      setSubtitle('');
      setIcon('building');
      setLinkUrl('/properties');
      setDisplayOrder(String(items.length));
      setIsActive(true);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    const body = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      icon,
      linkUrl: linkUrl.trim(),
      displayOrder: Number(displayOrder) || 0,
      isActive,
    };

    try {
      if (editing) {
        await apiRequest(`/categories/${editing.id}`, { method: 'PUT', body });
        notify('Category updated.');
      } else {
        await apiRequest('/categories', { method: 'POST', body });
        notify('Category created.');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <Grid2x2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Browse by Category ({items.length})
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Manage the curated collection cards displayed above Featured Properties on the
              homepage.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadCategories()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30]"
          >
            <Plus className="h-4 w-4 text-[#C5A46D]" />
            Add Category
          </button>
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                  Order #{cat.displayOrder} • {cat.icon}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/categories/${cat.id}/toggle`, {
                      method: 'PATCH',
                      body: { isActive: !cat.isActive },
                    });
                    await loadCategories();
                  }}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                    cat.isActive
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-200 text-slate-600',
                  )}
                >
                  {cat.isActive ? 'Active' : 'Hidden'}
                </button>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">{cat.title}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{cat.subtitle}</p>
              <p className="mt-2 truncate text-[11px] text-slate-400">{cat.linkUrl}</p>
            </div>

            <div className="mt-4 flex justify-end gap-1.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => openModal(cat)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/categories/${cat.id}`, { method: 'DELETE' });
                  notify('Category deleted.');
                  await loadCategories();
                }}
                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close backdrop"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Category Card' : 'Add Category Card'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. High Value in KDMC"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Subtitle / Count *
                </label>
                <input
                  required
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. 42 listings"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Icon</label>
                  <select
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    {ICONS.map((i) => (
                      <option key={i.key} value={i.key}>
                        {i.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Destination Link *
                </label>
                <input
                  required
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="/properties?location=KDMC"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#142B45]"
                />
                Visible on Homepage
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-[#142B45] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
