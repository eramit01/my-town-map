import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../../features/auth/auth.types.js';
import { AppError } from '../errors/AppError.js';

export type Permission =
  | 'dashboard:view'
  | 'properties:view'
  | 'properties:create'
  | 'properties:edit'
  | 'properties:publish'
  | 'properties:delete'
  | 'locations:manage'
  | 'leads:view'
  | 'leads:create'
  | 'leads:edit'
  | 'leads:assign'
  | 'leads:export'
  | 'leads:delete'
  | 'agents:manage'
  | 'users:manage'
  | 'roles:manage'
  | 'cms:manage'
  | 'media:manage'
  | 'seo:manage'
  | 'settings:manage'
  | 'audit:view';

const ALL_PERMISSIONS: readonly Permission[] = [
  'dashboard:view',
  'properties:view',
  'properties:create',
  'properties:edit',
  'properties:publish',
  'properties:delete',
  'locations:manage',
  'leads:view',
  'leads:create',
  'leads:edit',
  'leads:assign',
  'leads:export',
  'leads:delete',
  'agents:manage',
  'users:manage',
  'roles:manage',
  'cms:manage',
  'media:manage',
  'seo:manage',
  'settings:manage',
  'audit:view',
];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  super_admin: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS.filter((p) => p !== 'roles:manage'),
  sales_manager: [
    'dashboard:view',
    'properties:view',
    'properties:create',
    'properties:edit',
    'properties:publish',
    'locations:manage',
    'leads:view',
    'leads:create',
    'leads:edit',
    'leads:assign',
    'leads:export',
    'agents:manage',
    'media:manage',
  ],
  agent: [
    'dashboard:view',
    'properties:view',
    'properties:create',
    'properties:edit',
    'leads:view',
    'leads:create',
    'leads:edit',
    'media:manage',
  ],
  content_manager: ['dashboard:view', 'properties:view', 'cms:manage', 'media:manage', 'seo:manage'],
  seo_manager: ['dashboard:view', 'properties:view', 'properties:edit', 'cms:manage', 'seo:manage'],
  customer: [],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function requirePermission(...permissions: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthorized('Authentication required'));
      return;
    }

    const allowed = permissions.every((perm) => hasPermission(req.user!.role, perm));
    if (!allowed) {
      next(AppError.forbidden('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
