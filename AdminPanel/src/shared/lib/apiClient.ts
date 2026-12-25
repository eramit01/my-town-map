import { env } from '@/shared/config/env';
import type { ApiResponse } from '@/shared/types/api.types';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, timeoutMs = 10_000, ...rest } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${env.apiUrl.replace(/\/$/, '')}${normalizedPath}`;

  try {
    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem('mtm_admin_token') : null;

    const response = await fetch(url, {
      credentials: 'include',
      ...rest,
      signal: options.signal ?? controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? ((await response.json()) as ApiResponse<T>) : null;

    if (!response.ok || !payload || !payload.success) {
      const errorMessage =
        payload && !payload.success
          ? payload.error.message
          : `Request failed with status ${response.status}`;
      const errorCode = payload && !payload.success ? payload.error.code : 'HTTP_ERROR';
      const errorDetails = payload && !payload.success ? payload.error.details : undefined;

      throw new ApiClientError(errorMessage, response.status, errorCode, errorDetails);
    }

    return payload.data;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError('Request timed out', 408, 'TIMEOUT');
    }
    throw new ApiClientError(
      err instanceof Error ? err.message : 'Network error',
      0,
      'NETWORK_ERROR',
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
