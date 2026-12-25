export type ListingType = 'buy' | 'rent';
export type PropertyStatus = 'draft' | 'active' | 'sold' | 'rented';
export type FurnishingType = 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
export type PossessionStatus = 'Ready to Move' | 'Under Construction' | 'New Launch';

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
  projectName?: string | null;
  developerName?: string | null;
  listingType: ListingType;
  propertyType: string;
  category: string;
  price: number;
  location: string;
  city: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  bedrooms: number;
  bathrooms: number;
  carpetArea: number;
  builtupArea: number | null;
  areaUnit: string;
  furnishing: FurnishingType;
  parking: number;
  possessionStatus: PossessionStatus;
  description: string;
  amenities: string[];
  nearbyFacilities: NearbyFacility[];
  videoUrl: string | null;
  status: PropertyStatus;
  isFeatured: boolean;
  isLuxury: boolean;
  agentId: number | null;
  agent: PropertyAgentSummary | null;
  images: PropertyMediaItem[];
  floorPlans: PropertyMediaItem[];
  featuredImage: string;
  seoTitle: string | null;
  seoDescription: string | null;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyListQuery {
  q?: string;
  developer?: string;
  location?: string;
  type?: string;
  category?: string;
  listing?: ListingType | '';
  minPrice?: number;
  maxPrice?: number;
  budget?: string;
  bedrooms?: number | string;
  bathrooms?: number | string;
  minArea?: number;
  maxArea?: number;
  furnishing?: string;
  possession?: string;
  featured?: boolean;
  luxury?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}

export interface PaginatedProperties {
  items: Property[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
