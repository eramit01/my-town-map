import { apiRequest } from '@/shared/lib/apiClient';
import type { BrowseCategory } from '../types/category.types';

export const categoriesApi = {
  listActive(signal?: AbortSignal): Promise<BrowseCategory[]> {
    return apiRequest<BrowseCategory[]>('/categories/active', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },
};
