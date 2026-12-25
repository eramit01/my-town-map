import { apiRequest } from '@/shared/lib/apiClient';
import type { HealthStatus } from '../types/health.types';

export const healthApi = {
  getStatus(signal?: AbortSignal): Promise<HealthStatus> {
    return apiRequest<HealthStatus>('/health', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },
};
