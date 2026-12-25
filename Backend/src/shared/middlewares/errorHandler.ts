import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../../config/env.js';
import { AppError } from '../errors/AppError.js';
import type { ApiErrorResponse } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

interface MySqlError extends Error {
  code?: string;
  errno?: number;
}

function isMySqlError(err: unknown): err is MySqlError {
  return err instanceof Error && 'code' in err && typeof (err as MySqlError).code === 'string';
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.flatten(),
      },
    });
    return;
  }

  if (isMySqlError(err)) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({
        success: false,
        error: {
          code: 'DUPLICATE_ENTRY',
          message: 'A record with the same unique value already exists',
        },
      });
      return;
    }

    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_REFERENCE',
          message: 'Referenced record does not exist',
        },
      });
      return;
    }
  }

  logger.error({ err }, 'Unhandled application error');

  const message =
    env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err instanceof Error
        ? err.message
        : 'Internal server error';

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message,
    },
  });
}
