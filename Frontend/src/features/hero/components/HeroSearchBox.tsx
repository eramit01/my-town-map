'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  IndianRupee,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { HeroConfig, HeroSearchFilters } from '../types/hero.types';

interface HeroSearchBoxProps {
  config: HeroConfig;
}

interface DropdownOption {
  label: string;
  value: string;
}

interface DownwardDropdownProps {
  label: string;
  placeholder: string;
  value: string;
  options: DropdownOption[];
  icon: ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (value: string) => void;
}

function DownwardDropdown({
  label,
  placeholder,
  value,
  options,
  icon,
  isOpen,
  onToggle,
  onSelect,
}: DownwardDropdownProps) {
  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? placeholder;
  const hasSelection = value !== '';

  return (
    <div className={cn('relative', isOpen ? 'z-50' : 'z-10')}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={cn(
          'flex h-[54px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 text-left transition-all duration-150',
          isOpen
            ? 'border-navy bg-surface shadow-xs ring-2 ring-navy/12'
            : hasSelection
              ? 'border-navy/40 bg-navy/[0.03] hover:border-navy/60 hover:bg-surface'
              : 'border-hairline bg-canvas/60 hover:border-navy/30 hover:bg-surface',
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
              hasSelection || isOpen ? 'bg-navy text-gold' : 'bg-surface text-gold shadow-2xs',
            )}
          >
            {icon}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {label}
            </span>
            <span
              className={cn(
                'mt-0.5 truncate text-[13px] font-semibold',
                hasSelection ? 'text-navy' : 'text-charcoal',
              )}
            >
              {selectedLabel}
            </span>
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {hasSelection && (
            <span
              role="button"
              tabIndex={0}
              aria-label={`Clear ${label}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelect('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelect('');
                }
              }}
              className="flex h-5 w-5 items-center justify-center rounded-full text-muted transition hover:bg-hairline hover:text-navy"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-muted transition-transform duration-200',
              isOpen && 'rotate-180 text-navy',
            )}
          />
        </span>
      </button>

      {/* Always opens downward on top of everything below */}
      {isOpen && (
        <div
          role="listbox"
          aria-label={label}
          className="announcement-enter absolute left-0 right-0 top-full z-[100] mt-2 max-h-64 overflow-y-auto rounded-xl border border-hairline bg-surface p-1.5 shadow-[0_24px_56px_-12px_rgba(13,29,48,0.42)] ring-1 ring-navy/5"
        >
          <button
            type="button"
            role="option"
            aria-selected={value === ''}
            onClick={() => onSelect('')}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left text-[13px] transition',
              value === ''
                ? 'bg-navy font-semibold text-white'
                : 'font-medium text-charcoal hover:bg-canvas hover:text-navy',
            )}
          >
            <span>{placeholder}</span>
            {value === '' && <Check className="h-3.5 w-3.5 text-gold" />}
          </button>

          {options.map((opt) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => onSelect(opt.value)}
                className={cn(
                  'mt-0.5 flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left text-[13px] transition',
                  active
                    ? 'bg-navy font-semibold text-white'
                    : 'font-medium text-charcoal hover:bg-canvas hover:text-navy',
                )}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-gold" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const INITIAL_FILTERS: HeroSearchFilters = {
  query: '',
  location: '',
  propertyType: '',
  budget: '',
  listingType: 'all',
  bedrooms: '',
  possession: '',
  verifiedOnly: true,
};

const BEDROOM_OPTIONS = ['1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'Studio'] as const;
const POSSESSION_OPTIONS = ['Ready to Move', 'Under Construction', 'New Launch'] as const;

export function HeroSearchBox({ config }: HeroSearchBoxProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [filters, setFilters] = useState<HeroSearchFilters>(INITIAL_FILTERS);
  const [openMenu, setOpenMenu] = useState<'location' | 'type' | 'budget' | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const locationOptions = useMemo(
    () => config.locations.map((loc) => ({ label: loc, value: loc })),
    [config.locations],
  );
  const typeOptions = useMemo(
    () => config.propertyTypes.map((type) => ({ label: type, value: type })),
    [config.propertyTypes],
  );

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (filters.listingType !== 'all') count += 1;
    if (filters.bedrooms) count += 1;
    if (filters.possession) count += 1;
    if (!filters.verifiedOnly) count += 1;
    return count;
  }, [filters.listingType, filters.bedrooms, filters.possession, filters.verifiedOnly]);

  const activeSummaryChips = useMemo(() => {
    const chips: { key: string; label: string; clear: () => void }[] = [];
    if (filters.location) {
      chips.push({
        key: 'location',
        label: filters.location,
        clear: () => setFilters((p) => ({ ...p, location: '' })),
      });
    }
    if (filters.propertyType) {
      chips.push({
        key: 'type',
        label: filters.propertyType,
        clear: () => setFilters((p) => ({ ...p, propertyType: '' })),
      });
    }
    if (filters.budget) {
      const budgetLabel =
        config.budgetRanges.find((b) => b.value === filters.budget)?.label ?? filters.budget;
      chips.push({
        key: 'budget',
        label: budgetLabel,
        clear: () => setFilters((p) => ({ ...p, budget: '' })),
      });
    }
    if (filters.listingType !== 'all') {
      chips.push({
        key: 'listing',
        label: filters.listingType === 'buy' ? 'For Sale' : 'For Rent',
        clear: () => setFilters((p) => ({ ...p, listingType: 'all' })),
      });
    }
    if (filters.bedrooms) {
      chips.push({
        key: 'bhk',
        label: filters.bedrooms,
        clear: () => setFilters((p) => ({ ...p, bedrooms: '' })),
      });
    }
    if (filters.possession) {
      chips.push({
        key: 'possession',
        label: filters.possession,
        clear: () => setFilters((p) => ({ ...p, possession: '' })),
      });
    }
    return chips;
  }, [filters, config.budgetRanges]);

  const navigateWithFilters = (nextFilters: HeroSearchFilters) => {
    const params = new URLSearchParams();
    if (nextFilters.query.trim()) params.set('q', nextFilters.query.trim());
    if (nextFilters.location) params.set('location', nextFilters.location);
    if (nextFilters.propertyType) params.set('type', nextFilters.propertyType);
    if (nextFilters.budget) params.set('budget', nextFilters.budget);
    if (nextFilters.listingType !== 'all') params.set('listing', nextFilters.listingType);
    if (nextFilters.bedrooms) params.set('bhk', nextFilters.bedrooms);
    if (nextFilters.possession) params.set('possession', nextFilters.possession);
    if (nextFilters.verifiedOnly) params.set('verified', 'true');

    const qs = params.toString();
    router.push(qs ? `/properties?${qs}` : '/properties');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setOpenMenu(null);
    navigateWithFilters(filters);
  };

  const handleQuickLocation = (loc: string) => {
    setOpenMenu(null);
    const updated = { ...filters, location: loc };
    setFilters(updated);
    navigateWithFilters(updated);
  };

  const handleClearAll = () => {
    setFilters(INITIAL_FILTERS);
    setOpenMenu(null);
  };

  return (
    <div ref={containerRef} className="relative z-40 mx-auto w-full max-w-5xl">
      {/* Elevated Search Shell — explicitly z-40 so dropdowns ALWAYS render ABOVE Popular Areas & bottom bar */}
      <div className="relative z-40 rounded-2xl bg-white/14 p-1.5 shadow-[0_32px_72px_-18px_rgba(13,29,48,0.65)] ring-1 ring-white/25 backdrop-blur-md sm:p-2">
        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Property search"
          className="rounded-xl border border-hairline/80 bg-surface p-4 text-left sm:p-5"
        >
          {/* Row 1: Primary Search Input + Deep Navy Search CTA */}
          <div className="group flex flex-col gap-2.5 rounded-xl border border-hairline bg-canvas/70 p-1.5 transition-all duration-200 focus-within:border-navy/45 focus-within:bg-surface focus-within:shadow-xs focus-within:ring-4 focus-within:ring-navy/8 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3 pl-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy/5 text-gold transition-colors group-focus-within:bg-navy group-focus-within:text-gold">
                <Search className="h-4 w-4" aria-hidden="true" />
              </span>
              <input
                type="text"
                value={filters.query}
                onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                onFocus={() => setOpenMenu(null)}
                placeholder={config.searchPlaceholder}
                aria-label="Search locality, landmark, or project"
                className="w-full min-w-0 bg-transparent py-2 text-sm font-medium text-charcoal placeholder:font-normal placeholder:text-muted focus:outline-none sm:text-[15px]"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                  aria-label="Clear search"
                  className="rounded-md p-1.5 text-muted transition hover:bg-hairline/70 hover:text-charcoal"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="group/btn inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-gold px-7 text-sm font-semibold tracking-wide text-white shadow-sm transition-all duration-150 hover:bg-gold-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <span>{config.searchButtonLabel || 'Search'}</span>
              <ArrowRight className="h-4 w-4 text-white transition-transform duration-150 group-hover/btn:translate-x-0.5" />
            </button>
          </div>

          {/* Row 2: Custom Downward-Opening Luxury Dropdowns + More Filters */}
          <div
            className={cn(
              'mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2',
              config.showFiltersButton ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
            )}
          >
            <DownwardDropdown
              label="Location"
              placeholder="All Locations"
              value={filters.location}
              options={locationOptions}
              icon={<MapPin className="h-4 w-4" />}
              isOpen={openMenu === 'location'}
              onToggle={() => setOpenMenu((prev) => (prev === 'location' ? null : 'location'))}
              onSelect={(val) => {
                setFilters((prev) => ({ ...prev, location: val }));
                setOpenMenu(null);
              }}
            />

            <DownwardDropdown
              label="Property Type"
              placeholder="All Types"
              value={filters.propertyType}
              options={typeOptions}
              icon={<Building2 className="h-4 w-4" />}
              isOpen={openMenu === 'type'}
              onToggle={() => setOpenMenu((prev) => (prev === 'type' ? null : 'type'))}
              onSelect={(val) => {
                setFilters((prev) => ({ ...prev, propertyType: val }));
                setOpenMenu(null);
              }}
            />

            <DownwardDropdown
              label="Budget"
              placeholder="Any Budget"
              value={filters.budget}
              options={config.budgetRanges}
              icon={<IndianRupee className="h-4 w-4" />}
              isOpen={openMenu === 'budget'}
              onToggle={() => setOpenMenu((prev) => (prev === 'budget' ? null : 'budget'))}
              onSelect={(val) => {
                setFilters((prev) => ({ ...prev, budget: val }));
                setOpenMenu(null);
              }}
            />

            {config.showFiltersButton && (
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setAdvancedOpen((prev) => !prev);
                }}
                aria-expanded={advancedOpen}
                className={cn(
                  'inline-flex h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border text-[13px] font-semibold transition-all duration-150',
                  advancedOpen || activeAdvancedCount > 0
                    ? 'border-navy bg-navy text-white shadow-xs'
                    : 'border-navy/25 bg-surface text-navy hover:border-navy hover:bg-canvas',
                )}
              >
                <SlidersHorizontal className="h-4 w-4 text-gold" />
                <span>More Filters</span>
                {activeAdvancedCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-semibold text-navy">
                    {activeAdvancedCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Active Selected Filters Summary Strip */}
          {activeSummaryChips.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-hairline/80 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-muted">Selected:</span>
                {activeSummaryChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-full border border-navy/15 bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-navy"
                  >
                    <span>{chip.label}</span>
                    <button
                      type="button"
                      onClick={chip.clear}
                      aria-label={`Remove ${chip.label}`}
                      className="cursor-pointer rounded-full p-0.5 text-muted hover:bg-hairline hover:text-navy"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-muted transition hover:text-navy"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Clear all</span>
              </button>
            </div>
          )}

          {/* Collapsible Advanced Filters Drawer */}
          {config.showFiltersButton && advancedOpen && (
            <div className="announcement-enter mt-4 rounded-xl border border-hairline bg-canvas p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Listing Mode
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-hairline bg-surface p-1">
                    {(
                      [
                        { key: 'all', label: 'All' },
                        { key: 'buy', label: 'Buy' },
                        { key: 'rent', label: 'Rent' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setFilters((prev) => ({ ...prev, listingType: opt.key }))}
                        className={cn(
                          'cursor-pointer rounded-md py-1.5 text-xs font-semibold transition',
                          filters.listingType === opt.key
                            ? 'bg-navy text-white'
                            : 'text-charcoal hover:bg-canvas',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Configuration
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {BEDROOM_OPTIONS.map((bhk) => {
                      const selected = filters.bedrooms === bhk;
                      return (
                        <button
                          key={bhk}
                          type="button"
                          onClick={() =>
                            setFilters((prev) => ({ ...prev, bedrooms: selected ? '' : bhk }))
                          }
                          className={cn(
                            'cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium transition',
                            selected
                              ? 'border-navy bg-navy text-white'
                              : 'border-hairline bg-surface text-charcoal hover:border-navy/30',
                          )}
                        >
                          {bhk}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Possession Status
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {POSSESSION_OPTIONS.map((status) => {
                      const selected = filters.possession === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() =>
                            setFilters((prev) => ({ ...prev, possession: selected ? '' : status }))
                          }
                          className={cn(
                            'cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium transition',
                            selected
                              ? 'border-navy bg-navy text-white'
                              : 'border-hairline bg-surface text-charcoal hover:border-navy/30',
                          )}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-charcoal">
                  <input
                    type="checkbox"
                    checked={filters.verifiedOnly}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, verifiedOnly: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-hairline accent-navy"
                  />
                  <ShieldCheck className="h-4 w-4 text-gold" />
                  <span>100% Verified Listings Only</span>
                </label>

                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted transition hover:text-navy"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset all</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Popular Locations Quick Chips — strictly lower stacking layer (z-10) so open dropdowns float cleanly above */}
      {config.showQuickLocations && config.locations.length > 0 && (
        <div className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-medium tracking-wide text-white/75">Popular Areas:</span>
          {config.locations.slice(0, 6).map((loc) => {
            const isSelected = filters.location === loc;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => handleQuickLocation(loc)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-xs transition',
                  isSelected
                    ? 'border-gold bg-gold text-navy font-semibold'
                    : 'border-white/20 bg-navy-dark/55 text-white/90 hover:border-gold hover:text-gold',
                )}
              >
                <MapPin className="h-3 w-3 shrink-0" />
                <span>{loc}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
