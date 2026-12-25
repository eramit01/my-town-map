'use client';

import { useEffect, useState } from 'react';
import { heroApi } from '../api/hero.api';
import { DEFAULT_HERO_CONFIG } from '../constants/defaultHero';
import type { HeroConfig } from '../types/hero.types';

interface UseHeroConfigResult {
  config: HeroConfig;
  isLoading: boolean;
}

export function useHeroConfig(): UseHeroConfigResult {
  const [config, setConfig] = useState<HeroConfig>(DEFAULT_HERO_CONFIG);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const remote = await heroApi.getConfig(controller.signal);
        setConfig(remote);
      } catch {
        // Gracefully keep DEFAULT_HERO_CONFIG if backend/DB is temporarily unavailable
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  return { config, isLoading };
}
