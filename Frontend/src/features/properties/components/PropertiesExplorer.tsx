'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { propertiesApi } from '../api/properties.api';
import { FALLBACK_PROPERTIES } from '../data/fallbackProperties';
import type { ListingType, Property, PropertyListQuery } from '../types/property.types';
import { PropertyCard } from './PropertyCard';

const PROPERTY_TYPES = ['Apartment', 'Villa', 'Penthouse', 'Residential Plot', 'Commercial Space'];
const LOCATIONS = ['Bandra', 'Worli', 'Powai', 'BKC', 'Thane', 'Navi Mumbai'];
const FURNISHING_OPTIONS = ['Unfurnished', 'Semi-Furnished', 'Fully Furnished'];
const BEDROOM_CHOICES = [1, 2, 3, 4, 5];

function applyClientFallbackFilter(items: Property[], q: PropertyListQuery): Property[] {
  const filtered = items.filter((p) => {
    if (q.listing && p.listingType !== q.listing) return false;
    if (q.location && !p.location.toLowerCase().includes(q.location.toLowerCase())) return false;
    if (q.type && p.propertyType.toLowerCase() !== q.type.toLowerCase()) return false;
    if (q.furnishing && p.furnishing !== q.furnishing) return false;
    if (q.featured && !p.isFeatured) return false;
    if (q.luxury && !p.isLuxury) return false;
    if (q.minPrice !== undefined && p.price < q.minPrice) return false;
    if (q.maxPrice !== undefined && p.price > q.maxPrice) return false;
    if (q.bedrooms) {
      const minBeds = parseInt(String(q.bedrooms), 10);
      if (!Number.isNaN(minBeds) && p.bedrooms < minBeds) return false;
    }
    if (q.bathrooms) {
      const minBaths = parseInt(String(q.bathrooms), 10);
      if (!Number.isNaN(minBaths) && p.bathrooms < minBaths) return false;
    }
    if (q.minArea !== undefined && p.carpetArea < q.minArea) return false;
    if (q.maxArea !== undefined && p.carpetArea > q.maxArea) return false;
    if (q.q) {
      const term = q.q.toLowerCase();
      const hay = `${p.title} ${p.developerName ?? ''} ${p.projectName ?? ''} ${p.location} ${p.city} ${p.address} ${p.propertyType}`.toLowerCase();
      if (!hay.includes(term)) return false;
    }
    if (q.developer) {
      const dev = q.developer.toLowerCase();
      const hay = `${p.developerName ?? ''} ${p.projectName ?? ''} ${p.title}`.toLowerCase();
      if (!hay.includes(dev)) return false;
    }
    return true;
  });

  if (q.sort === 'price_asc') return [...filtered].sort((a, b) => a.price - b.price);
  if (q.sort === 'price_desc') return [...filtered].sort((a, b) => b.price - a.price);
  return filtered;
}

export function PropertiesExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [queryText, setQueryText] = useState(searchParams.get('q') ?? '');
  const [developer, setDeveloper] = useState(searchParams.get('developer') ?? '');
  const [partnerLabel, setPartnerLabel] = useState(searchParams.get('partner') ?? '');
  const [listing, setListing] = useState<ListingType | ''>(
    (searchParams.get('listing') as ListingType | null) ?? '',
  );
  const [location, setLocation] = useState(searchParams.get('location') ?? '');
  const [propertyType, setPropertyType] = useState(searchParams.get('type') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [budget, setBudget] = useState(searchParams.get('budget') ?? '');
  const [bedrooms, setBedrooms] = useState(searchParams.get('bhk') ?? searchParams.get('bedrooms') ?? '');
  const [bathrooms, setBathrooms] = useState(searchParams.get('bathrooms') ?? '');
  const [minArea, setMinArea] = useState(searchParams.get('minArea') ?? '');
  const [maxArea, setMaxArea] = useState(searchParams.get('maxArea') ?? '');
  const [furnishing, setFurnishing] = useState(searchParams.get('furnishing') ?? '');
  const [luxuryOnly, setLuxuryOnly] = useState(searchParams.get('luxury') === 'true');
  const [featuredOnly, setFeaturedOnly] = useState(searchParams.get('featured') === 'true');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>(
    (searchParams.get('sort') as 'newest' | 'price_asc' | 'price_desc' | null) ?? 'newest',
  );
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const queryObj = useMemo<PropertyListQuery>(() => {
    const parsedMin = minPrice ? Number(minPrice) : undefined;
    const parsedMax = maxPrice ? Number(maxPrice) : undefined;
    const parsedMinArea = minArea ? Number(minArea) : undefined;
    const parsedMaxArea = maxArea ? Number(maxArea) : undefined;

    return {
      q: queryText.trim() || undefined,
      developer: developer.trim() || undefined,
      listing: listing || undefined,
      location: location || undefined,
      type: propertyType || undefined,
      minPrice: parsedMin && !Number.isNaN(parsedMin) ? parsedMin : undefined,
      maxPrice: parsedMax && !Number.isNaN(parsedMax) ? parsedMax : undefined,
      budget: budget || undefined,
      bedrooms: bedrooms || undefined,
      bathrooms: bathrooms || undefined,
      minArea: parsedMinArea && !Number.isNaN(parsedMinArea) ? parsedMinArea : undefined,
      maxArea: parsedMaxArea && !Number.isNaN(parsedMaxArea) ? parsedMaxArea : undefined,
      furnishing: furnishing || undefined,
      luxury: luxuryOnly || undefined,
      featured: featuredOnly || undefined,
      sort,
      page,
      limit: 9,
    };
  }, [
    queryText,
    developer,
    listing,
    location,
    propertyType,
    minPrice,
    maxPrice,
    budget,
    bedrooms,
    bathrooms,
    minArea,
    maxArea,
    furnishing,
    luxuryOnly,
    featuredOnly,
    sort,
    page,
  ]);

  const loadProperties = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      try {
        const res = await propertiesApi.list(queryObj, signal);
        setItems(res.items);
        setTotal(res.total);
        setTotalPages(Math.max(1, res.totalPages));
      } catch {
        if (signal?.aborted) return;
        const fallback = applyClientFallbackFilter(FALLBACK_PROPERTIES, queryObj);
        setItems(fallback);
        setTotal(fallback.length);
        setTotalPages(1);
      } finally {
        if (!signal?.aborted) setIsLoading(false);
      }
    },
    [queryObj],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadProperties(controller.signal);
    }, 150);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProperties]);

  const clearAllFilters = () => {
    setQueryText('');
    setDeveloper('');
    setPartnerLabel('');
    setListing('');
    setLocation('');
    setPropertyType('');
    setMinPrice('');
    setMaxPrice('');
    setBudget('');
    setBedrooms('');
    setBathrooms('');
    setMinArea('');
    setMaxArea('');
    setFurnishing('');
    setLuxuryOnly(false);
    setFeaturedOnly(false);
    setSort('newest');
    setPage(1);
    router.replace('/properties');
  };

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (queryText.trim())
      chips.push({ key: 'q', label: `Search: "${queryText.trim()}"`, onClear: () => setQueryText('') });
    if (developer.trim())
      chips.push({
        key: 'developer',
        label: `Partner: ${partnerLabel || developer.trim()}`,
        onClear: () => {
          setDeveloper('');
          setPartnerLabel('');
        },
      });
    if (listing)
      chips.push({
        key: 'listing',
        label: listing === 'buy' ? 'For Sale' : 'For Rent',
        onClear: () => setListing(''),
      });
    if (location) chips.push({ key: 'loc', label: location, onClear: () => setLocation('') });
    if (propertyType)
      chips.push({ key: 'type', label: propertyType, onClear: () => setPropertyType('') });
    if (budget) chips.push({ key: 'budget', label: `Budget: ${budget}`, onClear: () => setBudget('') });
    if (minPrice)
      chips.push({ key: 'minP', label: `Min ₹${Number(minPrice).toLocaleString('en-IN')}`, onClear: () => setMinPrice('') });
    if (maxPrice)
      chips.push({ key: 'maxP', label: `Max ₹${Number(maxPrice).toLocaleString('en-IN')}`, onClear: () => setMaxPrice('') });
    if (bedrooms)
      chips.push({ key: 'bed', label: `${bedrooms}+ Bed`, onClear: () => setBedrooms('') });
    if (bathrooms)
      chips.push({ key: 'bath', label: `${bathrooms}+ Bath`, onClear: () => setBathrooms('') });
    if (minArea || maxArea)
      chips.push({
        key: 'area',
        label: `Area: ${minArea || '0'}–${maxArea || 'Any'} sq.ft.`,
        onClear: () => {
          setMinArea('');
          setMaxArea('');
        },
      });
    if (furnishing)
      chips.push({ key: 'furn', label: furnishing, onClear: () => setFurnishing('') });
    if (luxuryOnly)
      chips.push({ key: 'lux', label: 'Luxury Collection', onClear: () => setLuxuryOnly(false) });
    if (featuredOnly)
      chips.push({ key: 'feat', label: 'Featured', onClear: () => setFeaturedOnly(false) });
    return chips;
  }, [
    queryText,
    developer,
    partnerLabel,
    listing,
    location,
    propertyType,
    budget,
    minPrice,
    maxPrice,
    bedrooms,
    bathrooms,
    minArea,
    maxArea,
    furnishing,
    luxuryOnly,
    featuredOnly,
  ]);

  const filterSidebarContent = (
    <div className="space-y-5">
      {/* Search */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Keyword or Locality
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => {
              setQueryText(e.target.value);
              setPage(1);
            }}
            placeholder="Bandra, sea view, villa..."
            className="h-10 w-full rounded-lg border border-hairline bg-canvas/60 pl-9 pr-3 text-sm text-charcoal outline-none focus:border-navy focus:bg-surface"
          />
        </div>
      </div>

      {/* Buy / Rent */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Listing Type
        </span>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-hairline bg-canvas p-1">
          {[
            { value: '', label: 'All' },
            { value: 'buy', label: 'Buy' },
            { value: 'rent', label: 'Rent' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setListing(opt.value as ListingType | '');
                setPage(1);
              }}
              className={cn(
                'cursor-pointer rounded-md py-1.5 text-xs font-semibold transition',
                listing === opt.value
                  ? 'bg-navy text-white'
                  : 'text-charcoal hover:bg-surface',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Location */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Location
        </label>
        <select
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          className="h-10 w-full rounded-lg border border-hairline bg-surface px-3 text-sm text-charcoal outline-none focus:border-navy"
        >
          <option value="">All Locations</option>
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Property Type */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Property Type
        </label>
        <select
          value={propertyType}
          onChange={(e) => {
            setPropertyType(e.target.value);
            setPage(1);
          }}
          className="h-10 w-full rounded-lg border border-hairline bg-surface px-3 text-sm text-charcoal outline-none focus:border-navy"
        >
          <option value="">All Types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Price Range (INR)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setBudget('');
              setPage(1);
            }}
            placeholder="Min ₹"
            className="h-10 w-full rounded-lg border border-hairline bg-surface px-3 text-xs outline-none focus:border-navy"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setBudget('');
              setPage(1);
            }}
            placeholder="Max ₹"
            className="h-10 w-full rounded-lg border border-hairline bg-surface px-3 text-xs outline-none focus:border-navy"
          />
        </div>
      </div>

      {/* Bedrooms */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Bedrooms
        </span>
        <div className="flex flex-wrap gap-1.5">
          {BEDROOM_CHOICES.map((num) => {
            const active = bedrooms === String(num);
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setBedrooms(active ? '' : String(num));
                  setPage(1);
                }}
                className={cn(
                  'cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition',
                  active
                    ? 'border-navy bg-navy text-white'
                    : 'border-hairline bg-surface text-charcoal hover:border-navy/30',
                )}
              >
                {num}+
              </button>
            );
          })}
        </div>
      </div>

      {/* Bathrooms */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Bathrooms
        </span>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4].map((num) => {
            const active = bathrooms === String(num);
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setBathrooms(active ? '' : String(num));
                  setPage(1);
                }}
                className={cn(
                  'cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition',
                  active
                    ? 'border-navy bg-navy text-white'
                    : 'border-hairline bg-surface text-charcoal hover:border-navy/30',
                )}
              >
                {num}+
              </button>
            );
          })}
        </div>
      </div>

      {/* Area Range */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Carpet Area (sq.ft.)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minArea}
            onChange={(e) => {
              setMinArea(e.target.value);
              setPage(1);
            }}
            placeholder="Min sq.ft."
            className="h-10 w-full rounded-lg border border-hairline bg-surface px-3 text-xs outline-none focus:border-navy"
          />
          <input
            type="number"
            min={0}
            value={maxArea}
            onChange={(e) => {
              setMaxArea(e.target.value);
              setPage(1);
            }}
            placeholder="Max sq.ft."
            className="h-10 w-full rounded-lg border border-hairline bg-surface px-3 text-xs outline-none focus:border-navy"
          />
        </div>
      </div>

      {/* Furnishing */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Furnishing
        </label>
        <select
          value={furnishing}
          onChange={(e) => {
            setFurnishing(e.target.value);
            setPage(1);
          }}
          className="h-10 w-full rounded-lg border border-hairline bg-surface px-3 text-sm text-charcoal outline-none focus:border-navy"
        >
          <option value="">Any Furnishing</option>
          {FURNISHING_OPTIONS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {/* Luxury Toggle */}
      <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-charcoal">
        <input
          type="checkbox"
          checked={luxuryOnly}
          onChange={(e) => {
            setLuxuryOnly(e.target.checked);
            setPage(1);
          }}
          className="h-4 w-4 rounded accent-navy"
        />
        <span>Luxury Private Collection only</span>
      </label>

      {activeChips.length > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-hairline py-2 text-xs font-semibold text-navy hover:bg-canvas"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Clear All Filters</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Page Header */}
      <div className="border-b border-hairline pb-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          {developer ? 'Authorized Partner Portfolio' : 'Property Discovery'}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
            {developer
              ? `Properties by ${partnerLabel || developer}`
              : 'Verified Properties Across Mumbai'}
          </h1>
          {developer && (
            <button
              type="button"
              onClick={() => {
                setDeveloper('');
                setPartnerLabel('');
                router.replace('/properties');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-navy/20 bg-surface px-3.5 py-2 text-xs font-semibold text-navy hover:border-gold hover:text-gold"
            >
              <X className="h-3.5 w-3.5" />
              <span>Show All Developers</span>
            </button>
          )}
        </div>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {developer
            ? `Showing all verified active residences & commercial projects associated with ${partnerLabel || developer}.`
            : 'Filter residences, villas, penthouses, plots, and Grade-A commercial assets by location, budget, area, and specifications.'}
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-28 rounded-xl border border-hairline bg-surface p-5">
            <h2 className="mb-4 font-serif text-lg font-semibold text-navy">Refine Search</h2>
            {filterSidebarContent}
          </div>
        </aside>

        {/* Results Column */}
        <div className="lg:col-span-9">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-surface px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3 py-1.5 text-xs font-semibold text-navy lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-gold" />
                <span>Filters</span>
                {activeChips.length > 0 && (
                  <span className="rounded-full bg-navy px-1.5 text-[10px] text-white">
                    {activeChips.length}
                  </span>
                )}
              </button>

              <p className="text-xs font-medium text-muted">
                Showing <span className="font-semibold text-navy">{total}</span>{' '}
                {total === 1 ? 'property' : 'properties'}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <select
                aria-label="Sort properties"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as 'newest' | 'price_asc' | 'price_desc');
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-hairline bg-canvas px-3 text-xs font-medium text-charcoal outline-none focus:border-navy"
              >
                <option value="newest">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>

              <div className="hidden items-center rounded-lg border border-hairline bg-canvas p-0.5 sm:flex">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={cn(
                    'cursor-pointer rounded-md p-1.5 transition',
                    viewMode === 'grid' ? 'bg-navy text-white' : 'text-muted hover:text-navy',
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={cn(
                    'cursor-pointer rounded-md p-1.5 transition',
                    viewMode === 'list' ? 'bg-navy text-white' : 'text-muted hover:text-navy',
                  )}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 bg-surface px-3 py-1 text-xs font-medium text-navy"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onClear}
                    aria-label={`Remove ${chip.label}`}
                    className="rounded-full p-0.5 text-muted hover:bg-canvas hover:text-navy"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-gold hover:text-navy"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Property Grid / List */}
          <div className="mt-6">
            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-88 animate-pulse rounded-xl border border-hairline bg-surface"
                  />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-hairline bg-surface px-6 py-16 text-center">
                <h3 className="font-serif text-xl font-semibold text-navy">
                  No Properties Match Your Criteria
                </h3>
                <p className="mt-2 text-sm text-muted">
                  Try broadening your budget, area, or locality filters to view available listings.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold text-white hover:bg-navy-dark"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div
                className={cn(
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3'
                    : 'flex flex-col gap-5',
                )}
              >
                {items.map((property) => (
                  <PropertyCard key={property.id} property={property} layout={viewMode} />
                ))}
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-hairline bg-surface px-3 text-xs font-semibold text-navy disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="px-3 text-xs font-medium text-muted">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-hairline bg-surface px-3 text-xs font-semibold text-navy disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close filters backdrop"
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-navy-dark/55 backdrop-blur-xs"
          />
          <div className="mobile-drawer-enter fixed inset-y-0 right-0 z-10 flex w-full max-w-sm flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <h2 className="font-serif text-lg font-semibold text-navy">Filter Properties</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-charcoal hover:bg-canvas"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterSidebarContent}</div>
            <div className="border-t border-hairline p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full rounded-lg bg-navy py-2.5 text-sm font-semibold text-white"
              >
                View {total} Properties
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
