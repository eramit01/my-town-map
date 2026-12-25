import { apiRequest } from '@/shared/lib/apiClient';
import type { AuthResponse, AuthUser, LoginInput, RegisterInput } from '../types/auth.types';

export const authApi = {
  me(signal?: AbortSignal): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/auth/me', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },

  login(payload: LoginInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  register(payload: RegisterInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  logout(): Promise<{ loggedOut: boolean }> {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
    });
  },
};
