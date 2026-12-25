import { z } from 'zod';
import { ANNOUNCEMENT_VARIANTS } from './announcements.types.js';

const optionalTrimmedString = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((val) => (val.length === 0 ? null : val))
    .nullable()
    .optional();

const safeLinkUrlSchema = z
  .string()
  .trim()
  .max(500)
  .transform((val) => (val.length === 0 ? null : val))
  .refine(
    (val) => {
      if (val === null) return true;
      if (val.startsWith('/')) return !val.startsWith('//');
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Link URL must be a valid http(s) URL or relative path starting with /' },
  )
  .nullable()
  .optional();

const optionalDateTimeSchema = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? null : val))
  .refine((val) => val === null || !Number.isNaN(Date.parse(val)), {
    message: 'Must be a valid ISO date/time string',
  })
  .nullable()
  .optional();

const announcementBaseFields = {
  message: z.string().trim().min(3, 'Message must be at least 3 characters').max(280, 'Message cannot exceed 280 characters'),
  badge: optionalTrimmedString(40),
  linkUrl: safeLinkUrlSchema,
  linkLabel: optionalTrimmedString(60),
  variant: z.enum(ANNOUNCEMENT_VARIANTS).default('info'),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  startsAt: optionalDateTimeSchema,
  endsAt: optionalDateTimeSchema,
};

export const createAnnouncementSchema = z
  .object(announcementBaseFields)
  .refine(
    (data) => {
      if (data.startsAt && data.endsAt) {
        return Date.parse(data.endsAt) > Date.parse(data.startsAt);
      }
      return true;
    },
    { message: 'End date must be after start date', path: ['endsAt'] },
  );

export const updateAnnouncementSchema = z
  .object({
    message: announcementBaseFields.message.optional(),
    badge: optionalTrimmedString(40),
    linkUrl: safeLinkUrlSchema,
    linkLabel: optionalTrimmedString(60),
    variant: z.enum(ANNOUNCEMENT_VARIANTS).optional(),
    isActive: z.boolean().optional(),
    displayOrder: z.coerce.number().int().min(0).max(10000).optional(),
    startsAt: optionalDateTimeSchema,
    endsAt: optionalDateTimeSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  })
  .refine(
    (data) => {
      if (data.startsAt && data.endsAt) {
        return Date.parse(data.endsAt) > Date.parse(data.startsAt);
      }
      return true;
    },
    { message: 'End date must be after start date', path: ['endsAt'] },
  );

export const toggleAnnouncementSchema = z.object({
  isActive: z.boolean(),
});

export const reorderAnnouncementsSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.coerce.number().int().positive(),
        displayOrder: z.coerce.number().int().min(0).max(10000),
      }),
    )
    .min(1, 'At least one announcement item is required'),
});

export const announcementIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid announcement ID'),
});
