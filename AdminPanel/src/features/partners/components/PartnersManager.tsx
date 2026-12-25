'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Handshake, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

interface AdminPartner {
  id: number;
  name: string;
  slug: string;
  developerQuery: string;
  logoUrl: string;
  rowGroup: 1 | 2;
  tagline: string | null;
  isActive: boolean;
  displayOrder: number;
}

export function PartnersManager() {
  const [items, setItems] = useState<AdminPartner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [developerQuery, setDeveloperQuery] = useState('');
  const [logoUrl, setLogoUrl] = useState('/images/PartnersLogo/');
  const [rowGroup, setRowGroup] = useState<1 | 2>(1);
  const [tagline, setTagline] = useState('');

  const loadPartners = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await apiRequest<AdminPartner[]>('/partners', {
        method: 'GET',
        cache: 'no-store',
      });
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load partners');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPartners();
  }, [loadPartners]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/partners', {
        method: 'POST',
        body: {
          name: name.trim(),
          developerQuery: (developerQuery.trim() || name.trim()).slice(0, 120),
          logoUrl: logoUrl.trim(),
          rowGroup,
          tagline: tagline.trim() || null,
          isActive: true,
          displayOrder: items.length + 1,
        },
      });
      setName('');
      setDeveloperQuery('');
      setLogoUrl('/images/PartnersLogo/');
      setTagline('');
      notify('Partner added to homepage marquee.');
      await loadPartners();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add partner');
    }
  };

  const handleToggle = async (item: AdminPartner) => {
    await apiRequest(`/partners/${item.id}`, {
      method: 'PUT',
      body: { isActive: !item.isActive },
    });
    notify(`Updated "${item.name}".`);
    await loadPartners();
  };

  const handleSwitchRow = async (item: AdminPartner) => {
    const nextRow = item.rowGroup === 1 ? 2 : 1;
    await apiRequest(`/partners/${item.id}`, {
      method: 'PUT',
      body: { rowGroup: nextRow },
    });
    notify(`Moved "${item.name}" to Row ${nextRow}.`);
    await loadPartners();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <Handshake className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Developer Partners ({items.length})
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Manage the dual-row scrolling partner logos on the homepage and their associated property filter keyword.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadPartners()}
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
          className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-4"
        >
          <h2 className="text-sm font-bold text-slate-900">Add Developer Partner</h2>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Partner Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Oberoi Realty"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Property Developer Filter Keyword *
            </label>
            <input
              required
              value={developerQuery}
              onChange={(e) => setDeveloperQuery(e.target.value)}
              placeholder="e.g. Oberoi (matches developer_name / title)"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Logo Image URL *</label>
            <input
              required
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="/images/PartnersLogo/example.png"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Marquee Row</label>
              <select
                value={rowGroup}
                onChange={(e) => setRowGroup(Number(e.target.value) === 2 ? 2 : 1)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
              >
                <option value={1}>Row 1 (Left Scroll)</option>
                <option value={2}>Row 2 (Right Scroll)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Tagline</label>
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Optional"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 font-semibold text-white"
          >
            <Plus className="h-4 w-4 text-[#C5A46D]" /> Add Partner
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-8">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Filter Keyword</th>
                <th className="px-4 py-3">Row</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="truncate text-[10px] text-slate-400">{item.logoUrl}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{item.developerQuery}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void handleSwitchRow(item)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Row {item.rowGroup}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void handleToggle(item)}
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        item.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600',
                      )}
                    >
                      {item.isActive ? 'Visible' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/partners/${item.id}`, { method: 'DELETE' });
                        notify('Partner deleted.');
                        await loadPartners();
                      }}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
