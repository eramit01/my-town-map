'use client';

import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Eye,
  IndianRupee,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { HeroBackgroundStyle, UpdateHeroPayload } from '../types/hero.types';

const BG_THEMES: Record<Exclude<HeroBackgroundStyle, 'image'>, string> = {
  midnight: 'bg-gradient-to-b from-[#070d1f] via-[#0d1935] to-[#070d1f]',
  emerald: 'bg-gradient-to-br from-[#031914] via-[#092b23] to-[#05141c]',
  slate: 'bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950',
};

export function HeroLivePreview({ data }: { data: UpdateHeroPayload }) {
  const imageUrl =
    data.backgroundStyle === 'image'
      ? data.backgroundImageUrl || '/images/hero-real-estate.jpg'
      : null;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <Eye className="h-3.5 w-3.5 text-emerald-600" />
          <span>Public Hero Live Preview</span>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Updates live as you edit
        </span>
      </div>

      <div
        className={cn(
          'relative isolate overflow-hidden px-4 py-10 text-center text-white sm:px-8 sm:py-12',
          imageUrl
            ? 'bg-[#070d1d]'
            : BG_THEMES[data.backgroundStyle === 'image' ? 'midnight' : data.backgroundStyle],
        )}
      >
        {imageUrl && (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url("${imageUrl}")` }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-b from-[#060c1d]/72 via-[#091328]/48 to-[#060c1d]/82"
            />
          </>
        )}

        <div className="mx-auto flex max-w-4xl flex-col items-center">
          {data.eyebrowBadge && (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/45 px-3 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
              <CheckCircle2 className="h-3 w-3 text-amber-400" />
              {data.eyebrowBadge}
            </span>
          )}

          <h2 className="max-w-3xl text-xl font-extrabold tracking-tight text-white [text-shadow:0_2px_16px_rgba(2,6,23,0.65)] sm:text-3xl">
            {data.headline || 'Your Hero Headline'}
          </h2>
          <p className="mt-2 max-w-xl text-xs text-slate-100/90 sm:text-sm">
            {data.subtitle || 'Your hero subtitle'}
          </p>

          {/* Double-Layered Glass Frame Preview */}
          <div className="mt-5 w-full max-w-2xl rounded-[20px] bg-white/12 p-1.5 ring-1 ring-white/25 backdrop-blur-xl">
            <div className="rounded-[15px] bg-white p-3 text-left sm:p-4">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-1 pl-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                  <Search className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1 truncate text-xs text-slate-400">
                  {data.searchPlaceholder || 'Search locality, landmark, project...'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white">
                  {data.searchButtonLabel || 'Search'}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>

              <div
                className={cn(
                  'mt-2.5 grid grid-cols-2 gap-2',
                  data.showFiltersButton ? 'sm:grid-cols-4' : 'sm:grid-cols-3',
                )}
              >
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-[11px] font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 text-emerald-600" />
                    Locations ({data.locations.length})
                  </span>
                  <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-[11px] font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 truncate">
                    <Building2 className="h-3 w-3 text-emerald-600" />
                    Types ({data.propertyTypes.length})
                  </span>
                  <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-[11px] font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 truncate">
                    <IndianRupee className="h-3 w-3 text-emerald-600" />
                    Budget ({data.budgetRanges.length})
                  </span>
                  <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
                </div>
                {data.showFiltersButton && (
                  <div className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-2 text-[11px] font-semibold text-white">
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>More Filters</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {data.showQuickLocations && data.locations.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                <Sparkles className="h-3 w-3" />
                Trending:
              </span>
              {data.locations.slice(0, 6).map((loc) => (
                <span
                  key={loc}
                  className="rounded-full border border-white/20 bg-slate-950/45 px-2.5 py-0.5 text-[11px] text-white/95 backdrop-blur-md"
                >
                  {loc}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
