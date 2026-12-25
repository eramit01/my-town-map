'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import {
  ANNOUNCEMENT_VARIANTS,
  type Announcement,
  type AnnouncementPayload,
  type AnnouncementVariant,
} from '../types/announcement.types';

interface AnnouncementFormModalProps {
  isOpen: boolean;
  editingItem: Announcement | null;
  defaultDisplayOrder: number;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: AnnouncementPayload) => Promise<void>;
}

const VARIANT_LABELS: Record<AnnouncementVariant, { label: string; swatch: string }> = {
  info: { label: 'Info', swatch: 'bg-sky-500' },
  success: { label: 'Success', swatch: 'bg-emerald-500' },
  warning: { label: 'Warning', swatch: 'bg-amber-500' },
  urgent: { label: 'Urgent', swatch: 'bg-rose-500' },
  promo: { label: 'Promo', swatch: 'bg-indigo-500' },
};

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AnnouncementFormModal({
  isOpen,
  editingItem,
  defaultDisplayOrder,
  isSubmitting,
  onClose,
  onSubmit,
}: AnnouncementFormModalProps) {
  const [message, setMessage] = useState('');
  const [badge, setBadge] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [variant, setVariant] = useState<AnnouncementVariant>('info');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingItem) {
      setMessage(editingItem.message);
      setBadge(editingItem.badge ?? '');
      setLinkUrl(editingItem.linkUrl ?? '');
      setLinkLabel(editingItem.linkLabel ?? '');
      setVariant(editingItem.variant);
      setDisplayOrder(editingItem.displayOrder);
      setIsActive(editingItem.isActive);
      setStartsAt(toLocalDateTimeInput(editingItem.startsAt));
      setEndsAt(toLocalDateTimeInput(editingItem.endsAt));
    } else {
      setMessage('');
      setBadge('');
      setLinkUrl('');
      setLinkLabel('');
      setVariant('info');
      setDisplayOrder(defaultDisplayOrder);
      setIsActive(true);
      setStartsAt('');
      setEndsAt('');
    }
  }, [isOpen, editingItem, defaultDisplayOrder]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 3) {
      setFormError('Message must be at least 3 characters long.');
      return;
    }

    const startIso = startsAt ? new Date(startsAt).toISOString() : null;
    const endIso = endsAt ? new Date(endsAt).toISOString() : null;

    if (startIso && endIso && Date.parse(endIso) <= Date.parse(startIso)) {
      setFormError('End date & time must be after start date & time.');
      return;
    }

    try {
      await onSubmit({
        message: trimmedMessage,
        badge: badge.trim() || null,
        linkUrl: linkUrl.trim() || null,
        linkLabel: linkLabel.trim() || null,
        variant,
        isActive,
        displayOrder: Number.isFinite(displayOrder) ? Math.max(0, displayOrder) : 0,
        startsAt: startIso,
        endsAt: endIso,
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save announcement');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close modal backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-modal-title"
        className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 id="announcement-modal-title" className="text-base font-semibold">
              {editingItem ? 'Edit Announcement' : 'Add Announcement'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Appears in the top announcement bar on the public website
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 p-6">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </div>
          )}

          {/* Message */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="ann-message" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Announcement Message *
              </label>
              <span className="text-[11px] tabular-nums text-slate-400">
                {message.length}/280
              </span>
            </div>
            <textarea
              id="ann-message"
              required
              rows={2}
              maxLength={280}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Town Water Supply Maintenance scheduled on Sunday 9 AM - 12 PM."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          {/* Style Variant Picker */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Banner Style
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {ANNOUNCEMENT_VARIANTS.map((v) => {
                const info = VARIANT_LABELS[v];
                const selected = variant === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVariant(v)}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition',
                      selected
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800',
                    )}
                  >
                    <span className={cn('h-2.5 w-2.5 rounded-full', info.swatch)} />
                    <span>{info.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Badge + Display Order */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ann-badge" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Badge Pill (optional)
              </label>
              <input
                id="ann-badge"
                type="text"
                maxLength={40}
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. NEW, ALERT, EVENT"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label htmlFor="ann-order" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Display Order
              </label>
              <input
                id="ann-order"
                type="number"
                min={0}
                max={10000}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Optional CTA Link */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ann-link-url" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Action Link URL (optional)
              </label>
              <input
                id="ann-link-url"
                type="text"
                maxLength={500}
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="/events or https://..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label htmlFor="ann-link-label" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Link Button Text (optional)
              </label>
              <input
                id="ann-link-label"
                type="text"
                maxLength={60}
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="e.g. Learn more"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Optional Schedule */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ann-starts" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Start Date &amp; Time (optional)
              </label>
              <input
                id="ann-starts"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label htmlFor="ann-ends" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                End Date &amp; Time (optional)
              </label>
              <input
                id="ann-ends"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Active toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <span className="block text-sm font-medium">Active on Public Site</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Show this message immediately in the top announcement bar
              </span>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
            />
          </label>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving...'
                : editingItem
                  ? 'Save Changes'
                  : 'Create Announcement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
