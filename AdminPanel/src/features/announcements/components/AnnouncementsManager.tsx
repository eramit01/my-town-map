'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Megaphone, Plus, RefreshCw } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useAdminAnnouncements } from '../hooks/useAdminAnnouncements';
import type { Announcement, AnnouncementPayload } from '../types/announcement.types';
import { AnnouncementFormModal } from './AnnouncementFormModal';
import { AnnouncementList } from './AnnouncementList';
import { AnnouncementPreviewBar } from './AnnouncementPreviewBar';

type FilterTab = 'all' | 'active' | 'inactive';

export function AnnouncementsManager() {
  const {
    announcements,
    isLoading,
    isSubmitting,
    error,
    refresh,
    createAnnouncement,
    updateAnnouncement,
    toggleAnnouncement,
    moveAnnouncement,
    deleteAnnouncement,
  } = useAdminAnnouncements();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Announcement | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const activeCount = announcements.filter((a) => a.isActive).length;
    return {
      total: announcements.length,
      active: activeCount,
      inactive: announcements.length - activeCount,
    };
  }, [announcements]);

  const filteredAnnouncements = useMemo(() => {
    if (filter === 'active') return announcements.filter((a) => a.isActive);
    if (filter === 'inactive') return announcements.filter((a) => !a.isActive);
    return announcements;
  }, [announcements, filter]);

  const showNotice = (msg: string) => {
    setActionError(null);
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleOpenCreate = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: Announcement) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: AnnouncementPayload) => {
    if (editingItem) {
      await updateAnnouncement(editingItem.id, payload);
      showNotice('Announcement updated successfully.');
    } else {
      await createAnnouncement(payload);
      showNotice('Announcement created and published.');
    }
  };

  const handleToggle = async (id: number, nextActive: boolean) => {
    try {
      await toggleAnnouncement(id, nextActive);
      showNotice(nextActive ? 'Announcement activated.' : 'Announcement hidden.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleMove = async (id: number, direction: 'up' | 'down') => {
    try {
      await moveAnnouncement(id, direction);
      showNotice('Display order updated.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reorder announcements');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteAnnouncement(id);
      showNotice('Announcement deleted.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete announcement');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Top Header Announcements
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
              Add multiple rotating announcements displayed on the public portal header bar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            Add Announcement
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <AnnouncementPreviewBar announcements={announcements} />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Active</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Hidden</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{stats.inactive}</p>
        </div>
      </div>

      {/* Feedback / Error banners */}
      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {(error || actionError) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {actionError ?? error}. Ensure the Backend server (port 5000) and MySQL are running and
          migrations have been applied.
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        {(
          [
            { key: 'all', label: `All (${stats.total})` },
            { key: 'active', label: `Active (${stats.active})` },
            { key: 'inactive', label: `Hidden (${stats.inactive})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition',
              filter === tab.key
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Announcements List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : (
        <AnnouncementList
          announcements={filteredAnnouncements}
          canReorder={filter === 'all'}
          onEdit={handleOpenEdit}
          onToggle={handleToggle}
          onMove={handleMove}
          onDelete={handleDelete}
        />
      )}

      {/* Create / Edit Modal */}
      <AnnouncementFormModal
        isOpen={modalOpen}
        editingItem={editingItem}
        defaultDisplayOrder={announcements.length}
        isSubmitting={isSubmitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
