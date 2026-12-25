import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { JwtUserPayload, UserRole } from '../../features/auth/auth.types.js';
import { AppError } from '../errors/AppError.js';

export const AUTH_COOKIE_NAME = 'mtm_token';

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    return bearer.length > 0 ? bearer : null;
  }

  return null;
}

function verifyToken(token: string): JwtUserPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as unknown as JwtUserPayload;
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof decoded.sub === 'number' &&
      typeof decoded.email === 'string' &&
      typeof decoded.role === 'string'
    ) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.user = {
        id: payload.sub,
        name: payload.name,
        email: payload.email,
        role: payload.role,
      };
    }
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next(AppError.unauthorized('Authentication required'));
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    next(AppError.unauthorized('Invalid or expired session token'));
    return;
  }

  req.user = {
    id: payload.sub,
    name: payload.name,
    email: payload.email,
    role: payload.role,
  };
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthorized('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(AppError.forbidden('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
