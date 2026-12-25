import { z } from 'zod';
import {
  FURNISHING_TYPES,
  LISTING_TYPES,
  POSSESSION_STATUSES,
  PROPERTY_STATUSES,
} from './properties.types.js';

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional();

const nearbySchema = z.object({
  name: z.string().trim().min(1).max(120),
  distance: z.string().trim().min(1).max(40),
  category: z.string().trim().min(1).max(60),
});

export const createPropertySchema = z.object({
  title: z.string().trim().min(4, 'Property title must be at least 4 characters').max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
    .max(220)
    .optional(),
  projectName: optionalString(160),
  developerName: optionalString(160),
  reraNumber: optionalString(80),
  listingType: z.enum(LISTING_TYPES).default('buy'),
  propertyType: z.string().trim().min(2).max(60),
  category: z.string().trim().min(2).max(60).default('Residential'),
  price: z.coerce.number().int().min(0, 'Price cannot be negative').default(0),
  priceOnRequest: z.boolean().default(false),
  maintenanceCharges: z.coerce.number().int().min(0).max(10_000_000).nullable().optional(),
  bookingAmount: z.coerce.number().int().min(0).max(500_000_000).nullable().optional(),
  isNegotiable: z.boolean().default(true),
  location: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(80).default('India'),
  state: z.string().trim().min(2).max(80).default('Maharashtra'),
  city: z.string().trim().min(2).max(100).default('Mumbai'),
  sector: optionalString(100),
  address: z.string().trim().min(4).max(300),
  postalCode: optionalString(20),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  bedrooms: z.coerce.number().int().min(0).max(30).default(0),
  bathrooms: z.coerce.number().int().min(0).max(30).default(1),
  balconies: z.coerce.number().int().min(0).max(20).default(1),
  carpetArea: z.coerce.number().int().min(10).max(10_000_000),
  builtupArea: z.coerce.number().int().min(10).max(10_000_000).nullable().optional(),
  superBuiltupArea: z.coerce.number().int().min(10).max(10_000_000).nullable().optional(),
  areaUnit: z.string().trim().min(1).max(20).default('sq.ft.'),
  floorNumber: optionalString(30),
  totalFloors: z.coerce.number().int().min(0).max(200).nullable().optional(),
  furnishing: z.enum(FURNISHING_TYPES).default('Semi-Furnished'),
  parking: z.coerce.number().int().min(0).max(100).default(1),
  facing: optionalString(40),
  possessionStatus: z.enum(POSSESSION_STATUSES).default('Ready to Move'),
  possessionDate: optionalString(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(15_000),
  amenities: z.array(z.string().trim().min(1).max(80)).max(60).default([]),
  highlights: z.array(z.string().trim().min(1).max(160)).max(20).default([]),
  nearbyFacilities: z.array(nearbySchema).max(25).default([]),
  videoUrl: optionalString(500),
  brochureUrl: optionalString(500),
  virtualTourUrl: optionalString(500),
  status: z.enum(PROPERTY_STATUSES).default('active'),
  isFeatured: z.boolean().default(false),
  featuredOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isLuxury: z.boolean().default(false),
  agentId: z.coerce.number().int().positive().nullable().optional(),
  seoTitle: optionalString(180),
  seoDescription: optionalString(320),
  canonicalUrl: optionalString(300),
  ogImage: optionalString(500),
  initialImages: z.array(z.string().trim().min(1).max(500)).max(25).optional(),
  initialFloorPlans: z.array(z.string().trim().min(1).max(500)).max(10).optional(),
});

export const updatePropertySchema = createPropertySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' },
);

export const updatePropertyStatusSchema = z.object({
  status: z.enum(PROPERTY_STATUSES),
});

export const propertyIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid property ID'),
});

export const propertyMediaParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid property ID'),
  mediaId: z.coerce.number().int().positive('Invalid media ID'),
});

export const addMediaUrlSchema = z.object({
  url: z.string().trim().min(1).max(500),
  mediaType: z.enum(['image', 'floor_plan']).default('image'),
  altText: optionalString(200),
  isFeatured: z.boolean().default(false),
});

export const reorderMediaSchema = z.object({
  mediaIds: z.array(z.coerce.number().int().positive()).min(1).max(50),
});
