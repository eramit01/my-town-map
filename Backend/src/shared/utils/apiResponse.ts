import type { Response } from 'express';

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  options?: {
    statusCode?: number;
    message?: string;
    meta?: Record<string, unknown>;
  },
): Response<ApiSuccessResponse<T>> {
  const statusCode = options?.statusCode ?? 200;
  const payload: ApiSuccessResponse<T> = {
    success: true,
    ...(options?.message ? { message: options.message } : {}),
    data,
    ...(options?.meta ? { meta: options.meta } : {}),
  };
  return res.status(statusCode).json(payload);
}
