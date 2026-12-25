'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Clock,
  Home,
  Landmark,
  MapPin,
  Search,
  Sparkles,
  TrendingUp,
  Waves,
  X,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { categoriesApi } from '../api/categories.api';
import { DEFAULT_BROWSE_CATEGORIES } from '../constants/defaultCategories';
import type {
  BrowseCategory,
  CategoryIconKey,
  RecentlyViewedProperty,
} from '../types/category.types';
import { getRecentViewedProperties } from '../utils/recentViews';

const ICON_MAP: Record<CategoryIconKey, typeof Building2> = {
  building: Building2,
  sparkles: Sparkles,
  trending: TrendingUp,
  waves: Waves,
  search: Search,
  clock: Clock,
  home: Home,
  landmark: Landmark,
  map_pin: MapPin,
};

const VISUAL_BACKDROPS: Record<CategoryIconKey, { image: string; kicker: string }> = {
  building: { image: '/images/properties/apartment.jpg', kicker: 'Growth Corridor' },
  sparkles: { image: '/images/properties/villa.jpg', kicker: 'Most Preferred' },
  trending: { image: '/images/properties/commercial.jpg', kicker: 'High Yield' },
  waves: { image: '/images/hero-real-estate.jpg', kicker: 'Signature Skyline' },
  search: { image: '/images/properties/penthouse.jpg', kicker: 'Tailored For You' },
  clock: { image: '/images/hero-real-estate.jpg', kicker: 'Continue Exploring' },
  home: { image: '/images/properties/villa.jpg', kicker: 'Residences' },
  landmark: { image: '/images/properties/penthouse.jpg', kicker: 'Trophy Assets' },
  map_pin: { image: '/images/properties/apartment.jpg', kicker: 'Prime Area' },
};

export function BrowseByCategorySection() {
  const [categories, setCategories] = useState<BrowseCategory[]>(DEFAULT_BROWSE_CATEGORIES);
  const [recentViews, setRecentViews] = useState<RecentlyViewedProperty[]>([]);
  const [recentModalOpen, setRecentModalOpen] = useState(false);

  useEffect(() => {
    setRecentViews(getRecentViewedProperties());
    const controller = new AbortController();

    categoriesApi
      .listActive(controller.signal)
      .then((items) => {
        if (items.length > 0) {
          setCategories(items);
        }
      })
      .catch(() => {
        // Keep curated defaults when backend/DB is temporarily offline
      });

    return () => controller.abort();
  }, []);

  if (categories.length === 0) return null;

  const primaryCollections = categories.slice(0, 4);
  const smartCollections = categories.slice(4);

  return (
    <section
      aria-labelledby="browse-by-category-heading"
      className="relative border-b border-hairline bg-[#EEF3F9] py-16 sm:py-20 lg:py-24"
    >
      {/* Subtle architectural hairline top gold accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-gold/50 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2.5">
              <span aria-hidden="true" className="h-[1px] w-7 bg-gold" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-navy">
                Curated Discovery
              </p>
            </div>
            <h2
              id="browse-by-category-heading"
              className="mt-2.5 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl lg:text-[40px]"
            >
              Browse by Category
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-charcoal/75 sm:text-[15px]">
              Curated collections based on what buyers are searching
            </p>
          </div>

          <Link
            href="/properties"
            className="group inline-flex shrink-0 items-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white shadow-sm transition hover:bg-navy-dark"
          >
            <span>See All</span>
            <ArrowUpRight className="h-4 w-4 text-gold transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Row 1: 4 Editorial Photography Showcase Cards */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {primaryCollections.map((cat, index) => {
            const Icon = ICON_MAP[cat.icon] ?? Building2;
            const visual = VISUAL_BACKDROPS[cat.icon] ?? VISUAL_BACKDROPS.building;

            return (
              <Link
                key={cat.id}
                href={cat.linkUrl || '/properties'}
                className="group relative flex h-[300px] flex-col justify-between overflow-hidden rounded-2xl border border-navy/15 bg-navy-dark p-5 text-white shadow-[0_18px_40px_-20px_rgba(13,29,48,0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-[0_24px_48px_-16px_rgba(13,29,48,0.55)]"
              >
                {/* Architectural Background Photography */}
                <Image
                  src={visual.image}
                  alt={cat.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                />
                {/* Balanced Luxury Navy Gradient Scrim */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#001F48]/95 via-[#2E4A6F]/55 to-[#001F48]/40 transition-opacity duration-300 group-hover:via-[#2E4A6F]/45"
                />

                {/* Top Row: Icon Medallion + Listing Count Pill */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-navy-dark/60 text-gold backdrop-blur-md transition-colors duration-200 group-hover:border-gold group-hover:bg-gold group-hover:text-navy">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                  </span>

                  <span className="rounded-full border border-white/20 bg-navy-dark/65 px-3 py-1 text-[11px] font-semibold tracking-wide text-white/95 backdrop-blur-md">
                    {cat.subtitle}
                  </span>
                </div>

                {/* Bottom Content: Kicker, Serif Title, Gold Action Bar */}
                <div className="relative z-10">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
                    0{index + 1} · {visual.kicker}
                  </p>
                  <h3 className="mt-1.5 font-serif text-[22px] font-semibold leading-snug text-white">
                    {cat.title}
                  </h3>

                  <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/85 transition-colors group-hover:text-gold">
                      See All
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-all duration-200 group-hover:border-gold group-hover:bg-gold group-hover:text-navy">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Row 2: High-Contrast Personalized Discovery Strip (Similar Properties & Recent Searches) */}
        {smartCollections.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {smartCollections.map((cat, idx) => {
              const Icon = ICON_MAP[cat.icon] ?? Search;
              const isRecentCard = cat.icon === 'clock';
              const isNavyCard = idx % 2 === 0;
              const dynamicSubtitle =
                isRecentCard && recentViews.length > 0
                  ? `${recentViews.length} of last 5 properties viewed`
                  : cat.subtitle;

              const content = (
                <div className="flex w-full flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <span
                      className={cn(
                        'flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200',
                        isNavyCard
                          ? 'border-gold/35 bg-white/8 text-gold group-hover:bg-gold group-hover:text-navy'
                          : 'border-navy/15 bg-navy text-gold group-hover:bg-navy-dark',
                      )}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.8} />
                    </span>

                    <div className="min-w-0">
                      <p
                        className={cn(
                          'text-[10px] font-semibold uppercase tracking-[0.18em]',
                          isNavyCard ? 'text-gold' : 'text-gold-hover',
                        )}
                      >
                        {isRecentCard ? 'Personal Activity' : 'Smart Match'}
                      </p>
                      <h3
                        className={cn(
                          'mt-0.5 font-serif text-xl font-semibold',
                          isNavyCard ? 'text-white' : 'text-navy',
                        )}
                      >
                        {cat.title}
                      </h3>
                      <p
                        className={cn(
                          'mt-0.5 text-xs',
                          isNavyCard ? 'text-white/70' : 'text-muted',
                        )}
                      >
                        {dynamicSubtitle}
                      </p>
                    </div>
                  </div>

                  {/* Right Side: Thumbnail stack if recently viewed exist + See All Pill */}
                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    {isRecentCard && recentViews.length > 0 && (
                      <div className="flex -space-x-2">
                        {recentViews.slice(0, 3).map((v) => (
                          <div
                            key={v.slug}
                            className="relative h-8 w-8 overflow-hidden rounded-full border-2 border-surface bg-navy-dark"
                          >
                            <Image
                              src={v.featuredImage || '/images/hero-real-estate.jpg'}
                              alt={v.title}
                              fill
                              sizes="32px"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition',
                        isNavyCard
                          ? 'border border-gold/45 bg-gold/15 text-gold group-hover:bg-gold group-hover:text-navy'
                          : 'bg-navy text-white group-hover:bg-navy-dark',
                      )}
                    >
                      <span>See All</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              );

              const cardClasses = cn(
                'group flex w-full cursor-pointer items-center rounded-2xl border p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 sm:p-6',
                isNavyCard
                  ? 'border-navy bg-navy text-white hover:border-gold/60 hover:shadow-[0_18px_38px_-18px_rgba(13,29,48,0.55)]'
                  : 'border-hairline bg-surface text-charcoal hover:border-gold hover:shadow-[0_18px_38px_-18px_rgba(20,43,69,0.2)]',
              );

              if (isRecentCard && recentViews.length > 0) {
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setRecentModalOpen(true)}
                    className={cardClasses}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <Link key={cat.id} href={cat.linkUrl || '/properties'} className={cardClasses}>
                  {content}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Recently Viewed Properties Quick Modal */}
      {recentModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            aria-label="Close recently viewed modal"
            onClick={() => setRecentModalOpen(false)}
            className="fixed inset-0 bg-navy-dark/60 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-hairline bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Your Activity
                </p>
                <h3 className="font-serif text-xl font-semibold text-navy">
                  Last 5 Viewed Properties
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRecentModalOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-navy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="divide-y divide-hairline p-4">
              {recentViews.map((item) => (
                <Link
                  key={item.slug}
                  href={`/properties/${item.slug}`}
                  onClick={() => setRecentModalOpen(false)}
                  className="flex items-center gap-4 rounded-xl p-2.5 transition hover:bg-canvas"
                >
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-navy-dark">
                    <Image
                      src={item.featuredImage || '/images/hero-real-estate.jpg'}
                      alt={item.title}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-sm font-semibold text-navy">
                      {item.title}
                    </p>
                    <p className="text-xs text-muted">{item.location}</p>
                  </div>
                  <span className="shrink-0 font-serif text-sm font-semibold text-navy">
                    {item.priceLabel}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
