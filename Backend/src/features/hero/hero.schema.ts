import { z } from 'zod';
import { HERO_BACKGROUND_STYLES } from './hero.types.js';

const safeImageUrlSchema = z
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
    { message: 'Background image URL must be a valid http(s) URL or relative path starting with /' },
  )
  .nullable()
  .optional();

const heroBudgetOptionSchema = z.object({
  label: z.string().trim().min(1, 'Budget label is required').max(60),
  value: z
    .string()
    .trim()
    .min(1, 'Budget value is required')
    .max(60)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Budget value may only contain letters, numbers, hyphens, and underscores'),
});

export const updateHeroConfigSchema = z.object({
  eyebrowBadge: z
    .string()
    .trim()
    .max(80)
    .transform((val) => (val.length === 0 ? null : val))
    .nullable()
    .optional(),
  headline: z
    .string()
    .trim()
    .min(5, 'Headline must be at least 5 characters')
    .max(180, 'Headline cannot exceed 180 characters'),
  subtitle: z
    .string()
    .trim()
    .min(5, 'Subtitle must be at least 5 characters')
    .max(320, 'Subtitle cannot exceed 320 characters'),
  searchPlaceholder: z
    .string()
    .trim()
    .min(3, 'Search placeholder must be at least 3 characters')
    .max(120),
  searchButtonLabel: z.string().trim().min(1, 'Button label is required').max(40),
  backgroundStyle: z.enum(HERO_BACKGROUND_STYLES).default('image'),
  backgroundImageUrl: safeImageUrlSchema,
  showFiltersButton: z.boolean().default(true),
  showQuickLocations: z.boolean().default(false),
  locations: z
    .array(z.string().trim().min(1).max(60))
    .max(50)
    .transform((arr) => Array.from(new Set(arr))),
  propertyTypes: z
    .array(z.string().trim().min(1).max(60))
    .max(30)
    .transform((arr) => Array.from(new Set(arr))),
  budgetRanges: z.array(heroBudgetOptionSchema).max(20),
});
