import { z } from 'zod';
import { USER_ROLES } from './auth.types.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(180),
  phone: z
    .string()
    .trim()
    .max(30)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const createStaffUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(180),
  phone: z
    .string()
    .trim()
    .max(30)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional(),
  password: z.string().min(8).max(128),
  role: z.enum(USER_ROLES),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(USER_ROLES),
});

export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid user ID'),
});
