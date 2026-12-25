'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, MapPin, Plus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

const LEVELS = ['country', 'state', 'city', 'locality', 'sector', 'landmark'] as const;
type LocationLevel = (typeof LEVELS)[number];

interface LocationItem {
  id: number;
  name: string;
  slug: string;
  level: LocationLevel;
  parentId: number | null;
  parentName: string | null;
  description: string | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}

export function LocationsManager() {
  const [items, setItems] = useState<LocationItem[]>([]);
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [level, setLevel] = useState<LocationLevel>('locality');
  const [parentId, setParentId] = useState<string>('');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  const loadLocations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await apiRequest<LocationItem[]>('/locations', {
        method: 'GET',
        cache: 'no-store',
      });
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load locations');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/locations', {
        method: 'POST',
        body: {
          name: name.trim(),
          level,
          parentId: parentId ? Number(parentId) : null,
          description: description.trim() || null,
          isFeatured,
          isActive: true,
        },
      });
      setName('');
      setDescription('');
      setIsFeatured(false);
      notify('Location added to hierarchy.');
      await loadLocations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add location');
    }
  };

  const handleToggle = async (item: LocationItem, field: 'isActive' | 'isFeatured') => {
    try {
      await apiRequest(`/locations/${item.id}`, {
        method: 'PUT',
        body: { [field]: !item[field] },
      });
      await loadLocations();
      notify(`Updated "${item.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiRequest(`/locations/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((l) => l.id !== id));
      notify('Location removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const filtered = levelFilter === 'all' ? items : items.filter((l) => l.level === levelFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Location Hierarchy ({items.length})
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Manage countries, states, cities, localities, sectors, and landmarks powering search &amp; property selectors.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadLocations()}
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

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4"
        >
          <h2 className="text-sm font-bold text-slate-900">Add Location</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Juhu, Hiranandani Estate"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Hierarchy Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as LocationLevel)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm capitalize"
            >
              {LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Parent Location</label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            >
              <option value="">None (Top Level)</option>
              {items.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.level})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional short neighborhood note"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            Show in Featured Popular Areas
          </label>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D1D30]"
          >
            <Plus className="h-4 w-4 text-[#C5A46D]" />
            Add Location
          </button>
        </form>

        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-3">
            {(['all', ...LEVELS] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevelFilter(lv)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium capitalize',
                  levelFilter === lv ? 'bg-[#142B45] text-white' : 'bg-slate-100 text-slate-600',
                )}
              >
                {lv}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Parent</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((loc) => (
                  <tr key={loc.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{loc.name}</p>
                      <p className="text-[11px] text-slate-400">/{loc.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                        {loc.level}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{loc.parentName || '—'}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void handleToggle(loc, 'isActive')}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          loc.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600',
                        )}
                      >
                        {loc.isActive ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleToggle(loc, 'isFeatured')}
                          title="Toggle featured"
                          className={cn(
                            'rounded-lg border p-1.5',
                            loc.isFeatured
                              ? 'border-amber-200 bg-amber-50 text-amber-600'
                              : 'border-slate-200 text-slate-400',
                          )}
                        >
                          <Star className={cn('h-3.5 w-3.5', loc.isFeatured && 'fill-amber-400')} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(loc.id)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
