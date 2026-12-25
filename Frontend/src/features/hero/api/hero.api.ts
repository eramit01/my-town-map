import { apiRequest } from '@/shared/lib/apiClient';
import type { HeroConfig } from '../types/hero.types';

export const heroApi = {
  getConfig(signal?: AbortSignal): Promise<HeroConfig> {
    return apiRequest<HeroConfig>('/hero', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },
};
