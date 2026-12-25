import { apiRequest } from '@/shared/lib/apiClient';
import type { Announcement } from '../types/announcement.types';

export const announcementsApi = {
  getActive(signal?: AbortSignal): Promise<Announcement[]> {
    return apiRequest<Announcement[]>('/announcements/active', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },
};
