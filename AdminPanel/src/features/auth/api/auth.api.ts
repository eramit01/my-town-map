import { apiRequest } from '@/shared/lib/apiClient';
import type { AdminUser, CreateUserPayload, UserRole } from '../types/auth.types';

export const adminAuthApi = {
  me(signal?: AbortSignal): Promise<{ user: AdminUser }> {
    return apiRequest<{ user: AdminUser }>('/auth/me', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },

  login(email: string, password: string): Promise<{ user: AdminUser; token: string }> {
    return apiRequest<{ user: AdminUser; token: string }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },

  logout(): Promise<{ loggedOut: boolean }> {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' });
  },

  listUsers(params?: { role?: string; search?: string }): Promise<AdminUser[]> {
    const qs = new URLSearchParams();
    if (params?.role && params.role !== 'all') qs.set('role', params.role);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    return apiRequest<AdminUser[]>(query ? `/auth/users?${query}` : '/auth/users', {
      method: 'GET',
      cache: 'no-store',
    });
  },

  createUser(payload: CreateUserPayload): Promise<AdminUser> {
    return apiRequest<AdminUser>('/auth/users', {
      method: 'POST',
      body: payload,
    });
  },

  updateStatus(id: number, isActive: boolean): Promise<AdminUser> {
    return apiRequest<AdminUser>(`/auth/users/${id}/status`, {
      method: 'PATCH',
      body: { isActive },
    });
  },

  updateRole(id: number, role: UserRole): Promise<AdminUser> {
    return apiRequest<AdminUser>(`/auth/users/${id}/role`, {
      method: 'PATCH',
      body: { role },
    });
  },
};
