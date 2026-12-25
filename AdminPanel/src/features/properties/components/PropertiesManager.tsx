'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useAdminAuth } from '@/features/auth';
import { env } from '@/shared/config/env';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';
import { propertiesAdminApi } from '../api/properties.api';
import type { AdminProperty, PropertyStatus } from '../types/property.types';
import { PropertyFormModal } from './PropertyFormModal';

const STATUS_STYLES: Record<PropertyStatus, string> = {
  active: 'bg-emerald-100 text-emerald-800',
  draft: 'bg-slate-100 text-slate-700',
  sold: 'bg-amber-100 text-amber-800',
  rented: 'bg-blue-100 text-blue-800',
  archived: 'bg-zinc-200 text-zinc-700',
};

function formatPrice(prop: AdminProperty): string {
  if (prop.priceOnRequest) return 'Price on Request';
  if (prop.listingType === 'rent' || prop.listingType === 'lease') {
    return `₹${prop.price.toLocaleString('en-IN')}/mo`;
  }
  if (prop.price >= 10_000_000) {
    return `₹${(prop.price / 10_000_000).toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (prop.price >= 100_000) return `₹${(prop.price / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  return `₹${prop.price.toLocaleString('en-IN')}`;
}

export function PropertiesManager() {
  const { can } = useAdminAuth();
  const [items, setItems] = useState<AdminProperty[]>([]);
  const [total, setTotal] = useState(0);
  const [agents, setAgents] = useState<{ id: number; name: string }[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [listingFilter, setListingFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProperty | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const isTrashView = statusFilter === 'trash';

  const loadProperties = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await propertiesAdminApi.list({
        q: search,
        status: isTrashView ? undefined : statusFilter,
        deleted: isTrashView,
        listing: listingFilter,
        limit: 50,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load properties');
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter, isTrashView, listingFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadProperties(), 200);
    return () => window.clearTimeout(timer);
  }, [loadProperties]);

  useEffect(() => {
    apiRequest<{ id: number; name: string }[]>('/agents')
      .then(setAgents)
      .catch(() => undefined);
  }, []);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleStatusChange = async (id: number, status: PropertyStatus) => {
    try {
      const updated = await propertiesAdminApi.updateStatus(id, status);
      setItems((prev) => prev.map((p) => (p.id === id ? updated : p)));
      notify(`Property marked as ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status');
    }
  };

  const handleDuplicate = async (id: number) => {
    try {
      await propertiesAdminApi.duplicate(id);
      await loadProperties();
      notify('Property duplicated as draft.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to duplicate property');
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await propertiesAdminApi.restore(id);
      setItems((prev) => prev.filter((p) => p.id !== id));
      notify('Property restored as draft.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restore property');
    }
  };

  const handleDelete = async (id: number, permanent = false) => {
    try {
      await propertiesAdminApi.remove(id, permanent);
      setItems((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      notify(permanent ? 'Property permanently deleted.' : 'Property moved to trash.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete property');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Property Inventory ({total})
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              6-step listing wizard, draft/publish workflow, duplication, archiving, and soft-delete trash.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadProperties()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </button>
          {can('properties:create') && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30]"
            >
              <Plus className="h-4 w-4 text-[#C5A46D]" />
              Add Property
            </button>
          )}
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

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'active', 'draft', 'sold', 'rented', 'archived', 'trash'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition',
                statusFilter === s
                  ? s === 'trash'
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#142B45] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              {s}
            </button>
          ))}
          <select
            value={listingFilter}
            onChange={(e) => setListingFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
          >
            <option value="all">Buy, Rent &amp; Lease</option>
            <option value="buy">Sale Only</option>
            <option value="rent">Rent Only</option>
            <option value="lease">Lease Only</option>
          </select>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, project, locality..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-[#142B45] focus:bg-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Type / Listing</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Specs &amp; Views</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  Loading properties...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  {isTrashView
                    ? 'Trash is empty.'
                    : 'No properties found matching your filters.'}
                </td>
              </tr>
            ) : (
              items.map((prop) => (
                <tr key={prop.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                      {prop.title}
                      {prop.isFeatured && (
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {prop.location}, {prop.city}
                      {prop.reraNumber ? ` • RERA: ${prop.reraNumber}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-slate-700">{prop.propertyType}</span>
                    <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                      {prop.listingType}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#142B45]">{formatPrice(prop)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <p>
                      {prop.bedrooms > 0 ? `${prop.bedrooms} BHK • ` : ''}
                      {prop.carpetArea.toLocaleString('en-IN')} {prop.areaUnit}
                    </p>
                    <p className="text-[10px] text-slate-400">{prop.viewsCount} views</p>
                  </td>
                  <td className="px-4 py-3">
                    {isTrashView ? (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                        In Trash
                      </span>
                    ) : can('properties:publish') ? (
                      <select
                        value={prop.status}
                        onChange={(e) =>
                          void handleStatusChange(prop.id, e.target.value as PropertyStatus)
                        }
                        className={cn(
                          'rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize outline-none',
                          STATUS_STYLES[prop.status],
                        )}
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="sold">Sold</option>
                        <option value="rented">Rented</option>
                        <option value="archived">Archived</option>
                      </select>
                    ) : (
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize',
                          STATUS_STYLES[prop.status],
                        )}
                      >
                        {prop.status}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {isTrashView ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleRestore(prop.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(prop.id, true)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                          >
                            Delete Forever
                          </button>
                        </>
                      ) : (
                        <>
                          <a
                            href={`${env.publicSiteUrl}/properties/${prop.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View live page"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          {can('properties:create') && (
                            <button
                              type="button"
                              onClick={() => void handleDuplicate(prop.id)}
                              title="Duplicate as draft"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {can('properties:publish') && prop.status !== 'archived' && (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(prop.id, 'archived')}
                              title="Archive listing"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {can('properties:edit') && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(prop);
                                setModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                          )}
                          {can('properties:delete') &&
                            (confirmDeleteId === prop.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(prop.id, false)}
                                  className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white"
                                >
                                  Trash
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(prop.id)}
                                aria-label="Move to trash"
                                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ))}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PropertyFormModal
        isOpen={modalOpen}
        editing={editing}
        agents={agents}
        onClose={() => setModalOpen(false)}
        onSaved={async () => {
          await loadProperties();
          notify(editing ? 'Property updated successfully.' : 'Property saved successfully.');
        }}
      />
    </div>
  );
}
