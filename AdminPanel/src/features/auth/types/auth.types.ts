export const USER_ROLES = [
  'super_admin',
  'admin',
  'sales_manager',
  'agent',
  'content_manager',
  'seo_manager',
  'customer',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const STAFF_ROLES: readonly UserRole[] = [
  'super_admin',
  'admin',
  'sales_manager',
  'agent',
  'content_manager',
  'seo_manager',
];

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrator',
  sales_manager: 'Sales Manager',
  agent: 'Sales Agent',
  content_manager: 'Content Manager',
  seo_manager: 'SEO Manager',
  customer: 'Customer',
};

export type AdminPermission =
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

const ALL_PERMISSIONS: readonly AdminPermission[] = [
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

export const ROLE_PERMISSIONS: Record<UserRole, readonly AdminPermission[]> = {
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

export function hasAdminPermission(role: UserRole | undefined, permission: AdminPermission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  phone?: string | null;
  password: string;
  role: UserRole;
}
