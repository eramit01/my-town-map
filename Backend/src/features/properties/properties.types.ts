import type { RowDataPacket } from 'mysql2/promise';

export const LISTING_TYPES = ['buy', 'rent', 'lease'] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const PROPERTY_STATUSES = ['draft', 'active', 'sold', 'rented', 'archived'] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const FURNISHING_TYPES = ['Unfurnished', 'Semi-Furnished', 'Fully Furnished'] as const;
export type FurnishingType = (typeof FURNISHING_TYPES)[number];

export const POSSESSION_STATUSES = [
  'Ready to Move',
  'Under Construction',
  'New Launch',
] as const;
export type PossessionStatus = (typeof POSSESSION_STATUSES)[number];

export interface PropertyMediaItem {
  id: number;
  mediaType: 'image' | 'floor_plan';
  url: string;
  altText: string | null;
  isFeatured: boolean;
  displayOrder: number;
}

export interface NearbyFacility {
  name: string;
  distance: string;
  category: string;
}

export interface PropertyAgentSummary {
  id: number;
  slug: string;
  name: string;
  title: string;
  phone: string;
  whatsapp: string;
  email: string;
  photoUrl: string | null;
}

export interface Property {
  id: number;
  slug: string;
  title: string;
  projectName: string | null;
  developerName: string | null;
  reraNumber: string | null;
  listingType: ListingType;
  propertyType: string;
  category: string;
  price: number;
  priceOnRequest: boolean;
  maintenanceCharges: number | null;
  bookingAmount: number | null;
  isNegotiable: boolean;
  location: string;
  country: string;
  state: string;
  city: string;
  sector: string | null;
  address: string;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  carpetArea: number;
  builtupArea: number | null;
  superBuiltupArea: number | null;
  areaUnit: string;
  floorNumber: string | null;
  totalFloors: number | null;
  furnishing: FurnishingType;
  parking: number;
  facing: string | null;
  possessionStatus: PossessionStatus;
  possessionDate: string | null;
  description: string;
  amenities: string[];
  highlights: string[];
  nearbyFacilities: NearbyFacility[];
  videoUrl: string | null;
  brochureUrl: string | null;
  virtualTourUrl: string | null;
  status: PropertyStatus;
  isFeatured: boolean;
  featuredOrder: number;
  isLuxury: boolean;
  agentId: number | null;
  agent: PropertyAgentSummary | null;
  images: PropertyMediaItem[];
  floorPlans: PropertyMediaItem[];
  featuredImage: string;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  ogImage: string | null;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface PropertyRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  project_name?: string | null;
  developer_name?: string | null;
  rera_number?: string | null;
  listing_type: ListingType;
  property_type: string;
  category: string;
  price: number | string;
  price_on_request?: number;
  maintenance_charges?: number | null;
  booking_amount?: number | string | null;
  is_negotiable?: number;
  location: string;
  country?: string | null;
  state?: string | null;
  city: string;
  sector?: string | null;
  address: string;
  postal_code?: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  bedrooms: number;
  bathrooms: number;
  balconies?: number;
  carpet_area: number;
  builtup_area: number | null;
  super_builtup_area?: number | null;
  area_unit: string;
  floor_number?: string | null;
  total_floors?: number | null;
  furnishing: FurnishingType;
  parking: number;
  facing?: string | null;
  possession_status: PossessionStatus;
  possession_date?: string | null;
  description: string;
  amenities_json: string | string[];
  highlights_json?: string | string[] | null;
  nearby_json: string | NearbyFacility[];
  video_url: string | null;
  brochure_url?: string | null;
  virtual_tour_url?: string | null;
  status: PropertyStatus;
  is_featured: number;
  featured_order?: number;
  is_luxury: number;
  agent_id: number | null;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url?: string | null;
  og_image?: string | null;
  views_count: number;
  created_at: Date | string;
  updated_at: Date | string;
  deleted_at?: Date | string | null;
  agent_slug?: string | null;
  agent_name?: string | null;
  agent_title?: string | null;
  agent_phone?: string | null;
  agent_whatsapp?: string | null;
  agent_email?: string | null;
  agent_photo_url?: string | null;
}

export interface PropertyMediaRow extends RowDataPacket {
  id: number;
  property_id: number;
  media_type: 'image' | 'floor_plan';
  url: string;
  alt_text: string | null;
  is_featured: number;
  display_order: number;
}

export interface PropertySearchFilter {
  q?: string;
  developer?: string;
  location?: string;
  type?: string;
  category?: string;
  listing?: ListingType;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  minArea?: number;
  maxArea?: number;
  furnishing?: string;
  possession?: string;
  featured?: boolean;
  luxury?: boolean;
  status?: PropertyStatus;
  onlyDeleted?: boolean;
  includeDeleted?: boolean;
  agentId?: number;
  publicOnly?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page: number;
  limit: number;
}

export interface CreatePropertyInput {
  title: string;
  slug?: string;
  projectName?: string | null;
  developerName?: string | null;
  reraNumber?: string | null;
  listingType: ListingType;
  propertyType: string;
  category: string;
  price: number;
  priceOnRequest?: boolean;
  maintenanceCharges?: number | null;
  bookingAmount?: number | null;
  isNegotiable?: boolean;
  location: string;
  country?: string;
  state?: string;
  city: string;
  sector?: string | null;
  address: string;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  bedrooms: number;
  bathrooms: number;
  balconies?: number;
  carpetArea: number;
  builtupArea?: number | null;
  superBuiltupArea?: number | null;
  areaUnit: string;
  floorNumber?: string | null;
  totalFloors?: number | null;
  furnishing: FurnishingType;
  parking: number;
  facing?: string | null;
  possessionStatus: PossessionStatus;
  possessionDate?: string | null;
  description: string;
  amenities: string[];
  highlights?: string[];
  nearbyFacilities: NearbyFacility[];
  videoUrl?: string | null;
  brochureUrl?: string | null;
  virtualTourUrl?: string | null;
  status: PropertyStatus;
  isFeatured: boolean;
  featuredOrder?: number;
  isLuxury: boolean;
  agentId?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
  ogImage?: string | null;
  initialImages?: string[];
  initialFloorPlans?: string[];
}

export type UpdatePropertyInput = Partial<CreatePropertyInput>;
