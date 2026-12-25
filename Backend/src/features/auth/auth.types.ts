import type { RowDataPacket } from 'mysql2/promise';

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

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  password_hash: string;
  role: UserRole;
  avatar_url: string | null;
  is_active: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface RegisterInput {
  name: string;
  email: string;
  phone?: string | null;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CreateStaffUserInput {
  name: string;
  email: string;
  phone?: string | null;
  password: string;
  role: UserRole;
}

export interface JwtUserPayload {
  sub: number;
  email: string;
  name: string;
  role: UserRole;
}
