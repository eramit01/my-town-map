'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  ExternalLink,
  Pencil,
  Trash2,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { Announcement, AnnouncementVariant } from '../types/announcement.types';

interface AnnouncementListProps {
  announcements: Announcement[];
  canReorder?: boolean;
  onEdit: (item: Announcement) => void;
  onToggle: (id: number, isActive: boolean) => Promise<void>;
  onMove: (id: number, direction: 'up' | 'down') => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const VARIANT_BADGE_STYLES: Record<AnnouncementVariant, string> = {
  info: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  urgent: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  promo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
};

function getScheduleStatus(item: Announcement): { label: string; tone: string } {
  if (!item.isActive) {
    return { label: 'Inactive', tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' };
  }
  const now = Date.now();
  if (item.startsAt && Date.parse(item.startsAt) > now) {
    return { label: 'Scheduled', tone: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' };
  }
  if (item.endsAt && Date.parse(item.endsAt) < now) {
    return { label: 'Expired', tone: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' };
  }
  return { label: 'Live', tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' };
}

export function AnnouncementList({
  announcements,
  canReorder = true,
  onEdit,
  onToggle,
  onMove,
  onDelete,
}: AnnouncementListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  if (announcements.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          No announcements found
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Click &ldquo;Add Announcement&rdquo; above to publish messages to the top header bar.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {announcements.map((item, idx) => {
        const status = getScheduleStatus(item);
        const isBusy = busyId === item.id;
        const isDeleting = confirmDeleteId === item.id;

        return (
          <article
            key={item.id}
            className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            {/* Left: Order arrows + Details */}
            <div className="flex min-w-0 flex-1 items-start gap-3">
              {canReorder && (
                <div className="flex shrink-0 flex-col gap-1 pt-0.5">
                  <button
                    type="button"
                    disabled={idx === 0 || isBusy}
                    onClick={async () => {
                      setBusyId(item.id);
                      try {
                        await onMove(item.id, 'up');
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    aria-label="Move up"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === announcements.length - 1 || isBusy}
                    onClick={async () => {
                      setBusyId(item.id);
                      try {
                        await onMove(item.id, 'down');
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    aria-label="Move down"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', status.tone)}>
                    {status.label}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-medium capitalize',
                      VARIANT_BADGE_STYLES[item.variant],
                    )}
                  >
                    {item.variant}
                  </span>
                  {item.badge && (
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {item.badge}
                    </span>
                  )}
                  <span className="text-[11px] tabular-nums text-slate-400">
                    Order #{item.displayOrder}
                  </span>
                </div>

                <p className="mt-2 break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                  {item.message}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {item.linkUrl && (
                    <span className="inline-flex items-center gap-1">
                      <ExternalLink className="h-3 w-3" />
                      <span className="max-w-[240px] truncate">
                        {item.linkLabel ? `${item.linkLabel} → ` : ''}
                        {item.linkUrl}
                      </span>
                    </span>
                  )}
                  {(item.startsAt || item.endsAt) && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3 w-3" />
                      {item.startsAt ? new Date(item.startsAt).toLocaleString() : 'Now'} –{' '}
                      {item.endsAt ? new Date(item.endsAt).toLocaleString() : 'No expiry'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Controls */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0 dark:border-slate-800">
              {/* Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={item.isActive}
                aria-label={item.isActive ? 'Deactivate announcement' : 'Activate announcement'}
                disabled={isBusy}
                onClick={async () => {
                  setBusyId(item.id);
                  try {
                    await onToggle(item.id, !item.isActive);
                  } finally {
                    setBusyId(null);
                  }
                }}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50',
                  item.isActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform',
                    item.isActive ? 'translate-x-6' : 'translate-x-1',
                  )}
                />
              </button>

              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label="Edit announcement"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>

              {isDeleting ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyId(item.id);
                      try {
                        await onDelete(item.id);
                        setConfirmDeleteId(null);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(item.id)}
                  aria-label="Delete announcement"
                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 p-1.5 text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
