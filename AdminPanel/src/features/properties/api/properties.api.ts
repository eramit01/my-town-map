import { env } from '@/shared/config/env';
import { apiRequest } from '@/shared/lib/apiClient';
import type { AdminProperty, PropertyFormPayload, PropertyStatus } from '../types/property.types';

interface PaginatedResponse {
  items: AdminProperty[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const propertiesAdminApi = {
  list(params?: {
    q?: string;
    status?: string;
    listing?: string;
    deleted?: boolean;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.deleted) {
      qs.set('deleted', 'true');
    } else if (params?.status && params.status !== 'all') {
      qs.set('status', params.status);
    }
    if (params?.listing && params.listing !== 'all') qs.set('listing', params.listing);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return apiRequest<PaginatedResponse>(query ? `/properties/admin?${query}` : '/properties/admin', {
      method: 'GET',
      cache: 'no-store',
    });
  },

  create(payload: PropertyFormPayload) {
    return apiRequest<AdminProperty>('/properties', { method: 'POST', body: payload });
  },

  update(id: number, payload: Partial<PropertyFormPayload>) {
    return apiRequest<AdminProperty>(`/properties/${id}`, { method: 'PUT', body: payload });
  },

  updateStatus(id: number, status: PropertyStatus) {
    return apiRequest<AdminProperty>(`/properties/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  duplicate(id: number) {
    return apiRequest<AdminProperty>(`/properties/${id}/duplicate`, { method: 'POST' });
  },

  restore(id: number) {
    return apiRequest<AdminProperty>(`/properties/${id}/restore`, { method: 'POST' });
  },

  async uploadMediaFiles(id: number, files: FileList, mediaType: 'image' | 'floor_plan') {
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append('files', file));
    formData.append('mediaType', mediaType);

    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem('mtm_admin_token') : null;
    const res = await fetch(`${env.apiUrl.replace(/\/$/, '')}/properties/${id}/media/upload`, {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    const json = (await res.json()) as {
      success: boolean;
      data?: AdminProperty;
      error?: { message: string };
    };
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.error?.message || 'Upload failed');
    }
    return json.data;
  },

  addMediaUrl(id: number, url: string, mediaType: 'image' | 'floor_plan', isFeatured = false) {
    return apiRequest<AdminProperty>(`/properties/${id}/media`, {
      method: 'POST',
      body: { url, mediaType, isFeatured },
    });
  },

  setFeaturedMedia(propertyId: number, mediaId: number) {
    return apiRequest<AdminProperty>(`/properties/${propertyId}/media/${mediaId}/featured`, {
      method: 'PATCH',
    });
  },

  reorderMedia(propertyId: number, mediaIds: number[]) {
    return apiRequest<AdminProperty>(`/properties/${propertyId}/media/reorder`, {
      method: 'PATCH',
      body: { mediaIds },
    });
  },

  deleteMedia(propertyId: number, mediaId: number) {
    return apiRequest<{ id: number }>(`/properties/${propertyId}/media/${mediaId}`, {
      method: 'DELETE',
    });
  },

  remove(id: number, permanent = false) {
    return apiRequest<{ id: number }>(
      permanent ? `/properties/${id}?permanent=true` : `/properties/${id}`,
      { method: 'DELETE' },
    );
  },
};
