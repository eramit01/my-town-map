'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { Announcement, AnnouncementVariant } from '../types/announcement.types';

const PREVIEW_THEMES: Record<
  AnnouncementVariant,
  { bar: string; badge: string; icon: typeof Info }
> = {
  info: {
    bar: 'bg-[#0D1D30] text-white',
    badge: 'bg-[#C5A46D]/20 text-[#C5A46D] ring-1 ring-inset ring-[#C5A46D]/40',
    icon: Info,
  },
  success: {
    bar: 'bg-emerald-950 text-emerald-50',
    badge: 'bg-emerald-500/20 text-emerald-200 ring-1 ring-inset ring-emerald-400/30',
    icon: CheckCircle2,
  },
  warning: {
    bar: 'bg-amber-950 text-amber-50',
    badge: 'bg-amber-500/20 text-amber-200 ring-1 ring-inset ring-amber-400/30',
    icon: AlertTriangle,
  },
  urgent: {
    bar: 'bg-rose-950 text-rose-50',
    badge: 'bg-rose-500/25 text-rose-100 ring-1 ring-inset ring-rose-400/40',
    icon: Megaphone,
  },
  promo: {
    bar: 'bg-indigo-950 text-indigo-50',
    badge: 'bg-indigo-400/20 text-indigo-100 ring-1 ring-inset ring-indigo-300/30',
    icon: Sparkles,
  },
};

function isLiveNow(item: Announcement): boolean {
  if (!item.isActive) return false;
  const now = Date.now();
  if (item.startsAt && Date.parse(item.startsAt) > now) return false;
  if (item.endsAt && Date.parse(item.endsAt) < now) return false;
  return true;
}

export function AnnouncementPreviewBar({ announcements }: { announcements: Announcement[] }) {
  const liveItems = announcements.filter(isLiveNow);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex((prev) => (prev >= liveItems.length ? 0 : prev));
  }, [liveItems.length]);

  useEffect(() => {
    if (liveItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % liveItems.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [liveItems.length]);

  const current = liveItems[index] ?? liveItems[0];

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Eye className="h-3.5 w-3.5 text-emerald-600" />
          <span>Public Top Bar Auto-Slide Preview</span>
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          {liveItems.length} {liveItems.length === 1 ? 'active slide' : 'active slides'} auto-sliding
        </span>
      </div>

      {!current ? (
        <div className="px-4 py-4 text-center text-xs text-slate-500">
          No active announcements right now — the top announcement bar is hidden on the public site.
        </div>
      ) : (
        <div
          className={cn(
            'px-3 py-2.5 transition-colors duration-300 sm:px-5',
            PREVIEW_THEMES[current.variant].bar,
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={liveItems.length <= 1}
              onClick={() => setIndex((prev) => (prev - 1 + liveItems.length) % liveItems.length)}
              aria-label="Previous preview announcement"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white/75 transition hover:bg-white/10 disabled:opacity-25"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex-1 overflow-hidden">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${index * 100}%)` }}
              >
                {liveItems.map((item) => {
                  const Icon = PREVIEW_THEMES[item.variant].icon;
                  return (
                    <div
                      key={item.id}
                      className="flex w-full shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[#C5A46D]" />
                      {item.badge && (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                            PREVIEW_THEMES[item.variant].badge,
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                      <p className="text-xs font-medium text-white/95 sm:text-sm">{item.message}</p>
                      {item.linkUrl && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          {item.linkLabel || 'Learn more'}
                          <ArrowUpRight className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={liveItems.length <= 1}
              onClick={() => setIndex((prev) => (prev + 1) % liveItems.length)}
              aria-label="Next preview announcement"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white/75 transition hover:bg-white/10 disabled:opacity-25"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
