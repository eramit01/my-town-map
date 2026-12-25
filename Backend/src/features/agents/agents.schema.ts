import { z } from 'zod';

const optionalStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional();

export const createAgentSchema = z.object({
  userId: z.coerce.number().int().positive().nullable().optional(),
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .max(160)
    .optional(),
  title: z.string().trim().min(2).max(120).default('Real Estate Advisor'),
  bio: optionalStr(3000),
  licenseNumber: optionalStr(80),
  experienceYears: z.coerce.number().int().min(0).max(60).default(3),
  languages: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  specialties: z.array(z.string().trim().min(1).max(60)).max(15).default([]),
  phone: z.string().trim().min(6).max(30),
  whatsapp: z.string().trim().min(6).max(30),
  email: z.string().trim().toLowerCase().email().max(180),
  photoUrl: optionalStr(500),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateAgentSchema = createAgentSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'At least one field must be provided' },
);

export const toggleAgentSchema = z.object({
  isActive: z.boolean(),
});

export const agentIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid agent ID'),
});
