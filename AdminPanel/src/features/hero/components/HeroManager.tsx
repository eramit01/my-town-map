'use client';

import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  LayoutTemplate,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useAdminHeroConfig } from '../hooks/useAdminHeroConfig';
import { HERO_BACKGROUND_STYLES, type HeroBackgroundStyle } from '../types/hero.types';
import { HeroLivePreview } from './HeroLivePreview';

const BG_STYLE_LABELS: Record<HeroBackgroundStyle, { label: string; desc: string }> = {
  image: { label: 'Real Estate Photo', desc: 'Architectural twilight bg + overlay' },
  midnight: { label: 'Midnight Navy', desc: 'Deep luxury dark blue' },
  emerald: { label: 'Deep Emerald', desc: 'Rich estate green gradient' },
  slate: { label: 'Obsidian Slate', desc: 'Modern charcoal dark' },
};

function toSlugValue(label: string): string {
  const cleaned = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `budget-${Date.now()}`;
}

export function HeroManager() {
  const { form, setForm, updatedAt, isLoading, isSaving, error, reload, saveConfig, resetConfig } =
    useAdminHeroConfig();

  const [newLocation, setNewLocation] = useState('');
  const [newType, setNewType] = useState('');
  const [newBudgetLabel, setNewBudgetLabel] = useState('');
  const [newBudgetValue, setNewBudgetValue] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const showSuccess = (msg: string) => {
    setActionError(null);
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setActionError(null);

    if (form.headline.trim().length < 5) {
      setActionError('Headline must be at least 5 characters.');
      return;
    }
    if (form.subtitle.trim().length < 5) {
      setActionError('Subtitle must be at least 5 characters.');
      return;
    }

    try {
      await saveConfig({
        ...form,
        eyebrowBadge: form.eyebrowBadge?.trim() || null,
        headline: form.headline.trim(),
        subtitle: form.subtitle.trim(),
        searchPlaceholder: form.searchPlaceholder.trim(),
        searchButtonLabel: form.searchButtonLabel.trim() || 'Search',
        backgroundImageUrl: form.backgroundImageUrl?.trim() || null,
      });
      showSuccess('Hero section saved! Public homepage updated.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save hero settings');
    }
  };

  const handleReset = async () => {
    setActionError(null);
    try {
      await resetConfig();
      showSuccess('Hero section restored to defaults.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reset hero settings');
    }
  };

  const handleAddLocation = () => {
    const trimmed = newLocation.trim();
    if (!trimmed) return;
    if (!form.locations.includes(trimmed)) {
      setForm((prev) => ({ ...prev, locations: [...prev.locations, trimmed] }));
    }
    setNewLocation('');
  };

  const handleAddPropertyType = () => {
    const trimmed = newType.trim();
    if (!trimmed) return;
    if (!form.propertyTypes.includes(trimmed)) {
      setForm((prev) => ({ ...prev, propertyTypes: [...prev.propertyTypes, trimmed] }));
    }
    setNewType('');
  };

  const handleAddBudget = () => {
    const label = newBudgetLabel.trim();
    if (!label) return;
    const value = (newBudgetValue.trim() || toSlugValue(label)).replace(/[^a-zA-Z0-9_-]/g, '-');
    setForm((prev) => ({
      ...prev,
      budgetRanges: [...prev.budgetRanges, { label, value }],
    }));
    setNewBudgetLabel('');
    setNewBudgetValue('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <LayoutTemplate className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Homepage Hero &amp; Search
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
              Control the hero headline, real estate background image, and search filter dropdowns.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void reload()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
        </div>
      </div>

      {/* Feedback & Errors */}
      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {(error || actionError) && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {actionError ?? error}. Ensure Backend (port 5000) and MySQL are running and{' '}
          <code>npm run db:migrate</code> has been executed.
        </div>
      )}

      {/* Live Preview */}
      <HeroLivePreview data={form} />

      {/* Editor Form */}
      <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
        {/* Card 1: Headline & Copy */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Headline &amp; Search Copy
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Main messaging displayed on the homepage hero banner.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="hero-headline" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Headline *
                </label>
                <span className="text-[11px] tabular-nums text-slate-400">
                  {form.headline.length}/180
                </span>
              </div>
              <input
                id="hero-headline"
                type="text"
                required
                maxLength={180}
                value={form.headline}
                onChange={(e) => setForm((prev) => ({ ...prev, headline: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="hero-subtitle" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Subtitle *
                </label>
                <span className="text-[11px] tabular-nums text-slate-400">
                  {form.subtitle.length}/320
                </span>
              </div>
              <textarea
                id="hero-subtitle"
                required
                rows={2}
                maxLength={320}
                value={form.subtitle}
                onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="hero-eyebrow" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Eyebrow Badge (optional)
                </label>
                <input
                  id="hero-eyebrow"
                  type="text"
                  maxLength={80}
                  value={form.eyebrowBadge ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, eyebrowBadge: e.target.value || null }))
                  }
                  placeholder="Leave blank for clean look"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label htmlFor="hero-placeholder" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Search Input Placeholder *
                </label>
                <input
                  id="hero-placeholder"
                  type="text"
                  required
                  maxLength={120}
                  value={form.searchPlaceholder}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, searchPlaceholder: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label htmlFor="hero-btn-label" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Search Button Text *
                </label>
                <input
                  id="hero-btn-label"
                  type="text"
                  required
                  maxLength={40}
                  value={form.searchButtonLabel}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, searchButtonLabel: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Card 2: Background & Display Options */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Background &amp; Display Options
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Choose a real estate photo background or solid theme and control hero elements.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {HERO_BACKGROUND_STYLES.map((style) => {
              const info = BG_STYLE_LABELS[style];
              const active = form.backgroundStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, backgroundStyle: style }))}
                  className={cn(
                    'rounded-xl border p-3 text-left transition',
                    active
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800',
                  )}
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {info.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {info.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {form.backgroundStyle === 'image' && (
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="hero-bg-image"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                  Background Image URL
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      backgroundImageUrl: '/images/hero-real-estate.jpg',
                    }))
                  }
                  className="text-[11px] font-semibold text-blue-600 hover:underline"
                >
                  Use built-in luxury real estate photo
                </button>
              </div>
              <input
                id="hero-bg-image"
                type="text"
                maxLength={500}
                value={form.backgroundImageUrl ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, backgroundImageUrl: e.target.value || null }))
                }
                placeholder="/images/hero-real-estate.jpg or https://..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <span className="block text-xs font-semibold">Show &ldquo;Filters&rdquo; Button</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Allows visitors to open BHK, possession &amp; buy/rent filters
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.showFiltersButton}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, showFiltersButton: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-blue-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <span className="block text-xs font-semibold">Show Popular Location Chips</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Quick-click locality shortcuts beneath the search card
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.showQuickLocations}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, showQuickLocations: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-blue-600"
              />
            </label>
          </div>
        </section>

        {/* Card 3: Dropdown Filter Options (Locations, Property Types, Budgets) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Search Dropdown Options
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Manage the options displayed inside All Locations, All Types, and Any Budget dropdowns.
          </p>

          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            {/* Locations */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Locations ({form.locations.length})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLocation();
                    }
                  }}
                  placeholder="Add locality (e.g. Juhu)"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={handleAddLocation}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.locations.map((loc) => (
                  <span
                    key={loc}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {loc}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          locations: prev.locations.filter((item) => item !== loc),
                        }))
                      }
                      aria-label={`Remove ${loc}`}
                      className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Property Types */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Property Types ({form.propertyTypes.length})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPropertyType();
                    }
                  }}
                  placeholder="Add type (e.g. Office Space)"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={handleAddPropertyType}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.propertyTypes.map((type) => (
                  <span
                    key={type}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {type}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          propertyTypes: prev.propertyTypes.filter((item) => item !== type),
                        }))
                      }
                      aria-label={`Remove ${type}`}
                      className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Budget Ranges */}
          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <label className="mb-3 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Budget Ranges ({form.budgetRanges.length})
            </label>
            <div className="grid gap-2 sm:grid-cols-[1fr_200px_auto]">
              <input
                type="text"
                value={newBudgetLabel}
                onChange={(e) => setNewBudgetLabel(e.target.value)}
                placeholder="Display label (e.g. ₹2 Cr – ₹5 Cr)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                value={newBudgetValue}
                onChange={(e) => setNewBudgetValue(e.target.value)}
                placeholder="Query value (auto if empty)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={handleAddBudget}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Budget
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {form.budgetRanges.map((budget, index) => (
                <div
                  key={`${budget.value}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {budget.label}
                    </span>
                    <code className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {budget.value}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        budgetRanges: prev.budgetRanges.filter((_, i) => i !== index),
                      }))
                    }
                    aria-label={`Remove ${budget.label}`}
                    className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sticky Save Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {updatedAt
              ? `Last saved: ${new Date(updatedAt).toLocaleString()}`
              : 'Save changes to publish updates to the public homepage.'}
          </p>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? 'Saving...' : 'Save Hero Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
