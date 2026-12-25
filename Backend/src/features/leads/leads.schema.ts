import { z } from 'zod';
import { LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STATUSES } from './leads.types.js';

const optionalStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional();

const optionalIso = z
  .string()
  .trim()
  .transform((v) => (v.length === 0 ? null : v))
  .refine((v) => v === null || !Number.isNaN(Date.parse(v)), { message: 'Invalid date/time' })
  .nullable()
  .optional();

export const createLeadSchema = z.object({
  propertyId: z.coerce.number().int().positive().nullable().optional(),
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  phone: z.string().trim().min(6, 'Please enter a valid phone number').max(30),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => (v.length === 0 ? null : v))
    .refine((v) => v === null || z.string().email().safeParse(v).success, {
      message: 'Please enter a valid email address',
    })
    .nullable()
    .optional(),
  budget: optionalStr(80),
  preferredLocation: optionalStr(120),
  message: optionalStr(2000),
  source: z.enum(LEAD_SOURCES).default('website'),
  preferredVisitDate: optionalIso,
});

export const createManualLeadSchema = createLeadSchema.extend({
  source: z.enum(LEAD_SOURCES).default('manual'),
  status: z.enum(LEAD_STATUSES).default('new'),
  priority: z.enum(LEAD_PRIORITIES).default('medium'),
  assignedAgentId: z.coerce.number().int().positive().nullable().optional(),
  followUpDate: optionalIso,
  notes: optionalStr(3000),
});

export const updateLeadSchema = z
  .object({
    status: z.enum(LEAD_STATUSES).optional(),
    priority: z.enum(LEAD_PRIORITIES).optional(),
    budget: optionalStr(80),
    preferredLocation: optionalStr(120),
    assignedAgentId: z.coerce.number().int().positive().nullable().optional(),
    followUpDate: optionalIso,
    notes: optionalStr(3000),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required' });

export const addLeadActivitySchema = z.object({
  action: z.string().trim().min(2).max(120).default('Note added'),
  note: z.string().trim().min(1, 'Note cannot be empty').max(2000),
});

export const leadIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid lead ID'),
});
