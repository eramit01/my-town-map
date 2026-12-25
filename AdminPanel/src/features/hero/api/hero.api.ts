import { apiRequest } from '@/shared/lib/apiClient';
import type { HeroConfig, UpdateHeroPayload } from '../types/hero.types';

export const heroAdminApi = {
  getConfig(signal?: AbortSignal): Promise<HeroConfig> {
    return apiRequest<HeroConfig>('/hero', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },

  updateConfig(payload: UpdateHeroPayload): Promise<HeroConfig> {
    return apiRequest<HeroConfig>('/hero', {
      method: 'PUT',
      body: payload,
    });
  },

  resetConfig(): Promise<HeroConfig> {
    return apiRequest<HeroConfig>('/hero/reset', {
      method: 'POST',
    });
  },
};
