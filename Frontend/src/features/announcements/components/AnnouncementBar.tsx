'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Megaphone,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useAnnouncements } from '../hooks/useAnnouncements';
import type { AnnouncementVariant } from '../types/announcement.types';

const SLIDE_INTERVAL_MS = 4000;
const DISMISS_STORAGE_KEY = 'mtm_dismissed_announcements_sig';

const VARIANT_STYLES: Record<
  AnnouncementVariant,
  {
    bar: string;
    badge: string;
    icon: typeof Info;
    accentDot: string;
  }
> = {
  info: {
    bar: 'bg-navy-dark text-white border-b border-white/10',
    badge: 'bg-gold/20 text-gold ring-1 ring-inset ring-gold/40',
    icon: Info,
    accentDot: 'bg-gold',
  },
  success: {
    bar: 'bg-emerald-950 text-emerald-50 border-b border-emerald-900/80',
    badge: 'bg-emerald-500/20 text-emerald-200 ring-1 ring-inset ring-emerald-400/30',
    icon: CheckCircle2,
    accentDot: 'bg-emerald-400',
  },
  warning: {
    bar: 'bg-amber-950 text-amber-50 border-b border-amber-900/80',
    badge: 'bg-amber-500/20 text-amber-200 ring-1 ring-inset ring-amber-400/30',
    icon: AlertTriangle,
    accentDot: 'bg-amber-400',
  },
  urgent: {
    bar: 'bg-rose-950 text-rose-50 border-b border-rose-900/80',
    badge: 'bg-rose-500/25 text-rose-100 ring-1 ring-inset ring-rose-400/40',
    icon: Megaphone,
    accentDot: 'bg-rose-400',
  },
  promo: {
    bar: 'bg-indigo-950 text-indigo-50 border-b border-indigo-900/80',
    badge: 'bg-indigo-400/20 text-indigo-100 ring-1 ring-inset ring-indigo-300/30',
    icon: Sparkles,
    accentDot: 'bg-indigo-400',
  },
};

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function AnnouncementBar() {
  const { announcements } = useAnnouncements();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [dismissedSig, setDismissedSig] = useState<string | null>(null);

  const signature = useMemo(
    () => announcements.map((item) => `${item.id}:${item.updatedAt}`).join('|'),
    [announcements],
  );

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(DISMISS_STORAGE_KEY);
      if (saved) {
        setDismissedSig(saved);
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    }
  }, []);

  useEffect(() => {
    if (announcements.length === 0) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex((prev) => (prev >= announcements.length ? 0 : prev));
  }, [announcements.length]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (announcements.length > 0 ? (prev + 1) % announcements.length : 0));
  }, [announcements.length]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) =>
      announcements.length > 0 ? (prev - 1 + announcements.length) % announcements.length : 0,
    );
  }, [announcements.length]);

  useEffect(() => {
    if (announcements.length <= 1 || isPaused) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      return;
    }

    const timer = window.setInterval(handleNext, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [announcements.length, isPaused, handleNext]);

  const handleDismiss = useCallback(() => {
    if (!signature) return;
    setDismissedSig(signature);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, signature);
    } catch {
      // Ignore storage write failures
    }
  }, [signature]);

  if (announcements.length === 0 || (signature && dismissedSig === signature)) {
    return null;
  }

  const current = announcements[activeIndex] ?? announcements[0];
  if (!current) {
    return null;
  }

  const activeTheme = VARIANT_STYLES[current.variant] ?? VARIANT_STYLES.info;
  const hasMultiple = announcements.length > 1;

  return (
    <div
      role="region"
      aria-label="Town announcements"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={cn('w-full transition-colors duration-300', activeTheme.bar)}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6">
        {/* Left: Previous slide button */}
        <div className="flex shrink-0 items-center">
          {hasMultiple ? (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous announcement"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <span className="hidden h-7 w-7 sm:inline-flex" aria-hidden="true" />
          )}
        </div>

        {/* Center: Smooth Horizontal Auto-Sliding Track */}
        <div className="min-w-0 flex-1 overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {announcements.map((item) => {
              const itemTheme = VARIANT_STYLES[item.variant] ?? VARIANT_STYLES.info;
              const VariantIcon = itemTheme.icon;

              return (
                <div
                  key={item.id}
                  className="flex w-full shrink-0 flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-1 text-center"
                >
                  <span className="inline-flex shrink-0 items-center gap-1.5">
                    <VariantIcon className="h-3.5 w-3.5 shrink-0 text-gold sm:h-4 sm:w-4" />
                    {item.badge && (
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]',
                          itemTheme.badge,
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </span>

                  <p className="min-w-0 text-xs font-medium leading-snug text-white/95 sm:text-[13px]">
                    {item.message}
                  </p>

                  {item.linkUrl &&
                    (isExternalUrl(item.linkUrl) ? (
                      <a
                        href={item.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:bg-gold hover:text-navy sm:text-xs"
                      >
                        <span>{item.linkLabel || 'Learn more'}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : (
                      <Link
                        href={item.linkUrl}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:bg-gold hover:text-navy sm:text-xs"
                      >
                        <span>{item.linkLabel || 'Learn more'}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Indicators + Next + Dismiss */}
        <div className="flex shrink-0 items-center gap-1.5">
          {hasMultiple && (
            <div className="hidden items-center gap-1 pr-1 md:flex" role="tablist" aria-label="Select announcement">
              {announcements.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`Show announcement ${idx + 1} of ${announcements.length}`}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    'h-1.5 cursor-pointer rounded-full transition-all duration-300',
                    idx === activeIndex
                      ? cn('w-4', activeTheme.accentDot)
                      : 'w-1.5 bg-white/30 hover:bg-white/55',
                  )}
                />
              ))}
            </div>
          )}

          {hasMultiple && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next announcement"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss announcements"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white/65 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
