'use client';

import { useCallback, useEffect, useState } from 'react';
import { heroAdminApi } from '../api/hero.api';
import type { HeroConfig, UpdateHeroPayload } from '../types/hero.types';

export const DEFAULT_HERO_FORM: UpdateHeroPayload = {
  eyebrowBadge: 'Verified Luxury & Commercial Portfolio',
  headline: 'Discover Premier Luxury Homes & Commercial Spaces Across Mumbai',
  subtitle:
    'Map your dream home in Bandra, Worli, Powai, BKC, Thane & Navi Mumbai 100% verified.',
  searchPlaceholder: 'Search locality, landmark, or project name...',
  searchButtonLabel: 'Search',
  backgroundStyle: 'image',
  backgroundImageUrl: '/images/hero-real-estate.jpg',
  showFiltersButton: true,
  showQuickLocations: true,
  locations: ['Bandra', 'Worli', 'Powai', 'BKC', 'Thane', 'Navi Mumbai'],
  propertyTypes: ['Apartment', 'Villa', 'Residential Plot', 'Commercial Space', 'Penthouse'],
  budgetRanges: [
    { label: 'Under ₹50 Lakhs', value: '0-5000000' },
    { label: '₹50L – ₹1 Cr', value: '5000000-10000000' },
    { label: '₹1 Cr – ₹3 Cr', value: '10000000-30000000' },
    { label: '₹3 Cr – ₹7 Cr', value: '30000000-70000000' },
    { label: 'Above ₹7 Cr', value: '70000000-plus' },
  ],
};

function configToPayload(config: HeroConfig): UpdateHeroPayload {
  return {
    eyebrowBadge: config.eyebrowBadge,
    headline: config.headline,
    subtitle: config.subtitle,
    searchPlaceholder: config.searchPlaceholder,
    searchButtonLabel: config.searchButtonLabel,
    backgroundStyle: config.backgroundStyle,
    backgroundImageUrl: config.backgroundImageUrl,
    showFiltersButton: config.showFiltersButton,
    showQuickLocations: config.showQuickLocations,
    locations: config.locations,
    propertyTypes: config.propertyTypes,
    budgetRanges: config.budgetRanges,
  };
}

export function useAdminHeroConfig() {
  const [form, setForm] = useState<UpdateHeroPayload>(DEFAULT_HERO_FORM);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConfig = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const config = await heroAdminApi.getConfig(signal);
      setForm(configToPayload(config));
      setUpdatedAt(config.updatedAt);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Unable to load hero settings');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadConfig(controller.signal);
    return () => controller.abort();
  }, [loadConfig]);

  const saveConfig = useCallback(async (payload: UpdateHeroPayload) => {
    setIsSaving(true);
    setError(null);
    try {
      const saved = await heroAdminApi.updateConfig(payload);
      setForm(configToPayload(saved));
      setUpdatedAt(saved.updatedAt);
      return saved;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const resetConfig = useCallback(async () => {
    setIsSaving(true);
    setError(null);
    try {
      const reset = await heroAdminApi.resetConfig();
      setForm(configToPayload(reset));
      setUpdatedAt(reset.updatedAt);
      return reset;
    } finally {
      setIsSaving(false);
    }
  }, []);

  return {
    form,
    setForm,
    updatedAt,
    isLoading,
    isSaving,
    error,
    reload: () => loadConfig(),
    saveConfig,
    resetConfig,
  };
}
