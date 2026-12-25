import { apiRequest } from '@/shared/lib/apiClient';
import type { PartnerItem } from '../types/partner.types';

export const partnersApi = {
  listPublic(signal?: AbortSignal): Promise<PartnerItem[]> {
    return apiRequest<PartnerItem[]>('/partners/public', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },
};
