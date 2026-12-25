import { apiRequest } from '@/shared/lib/apiClient';
import type {
  Announcement,
  AnnouncementPayload,
  ReorderAnnouncementItem,
} from '../types/announcement.types';

export const announcementsAdminApi = {
  listAll(signal?: AbortSignal): Promise<Announcement[]> {
    return apiRequest<Announcement[]>('/announcements', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },

  create(payload: AnnouncementPayload): Promise<Announcement> {
    return apiRequest<Announcement>('/announcements', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: number, payload: Partial<AnnouncementPayload>): Promise<Announcement> {
    return apiRequest<Announcement>(`/announcements/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  toggleActive(id: number, isActive: boolean): Promise<Announcement> {
    return apiRequest<Announcement>(`/announcements/${id}/toggle`, {
      method: 'PATCH',
      body: { isActive },
    });
  },

  reorder(items: ReorderAnnouncementItem[]): Promise<Announcement[]> {
    return apiRequest<Announcement[]>('/announcements/reorder', {
      method: 'PATCH',
      body: { items },
    });
  },

  remove(id: number): Promise<{ id: number }> {
    return apiRequest<{ id: number }>(`/announcements/${id}`, {
      method: 'DELETE',
    });
  },
};
