import { apiRequest } from '@/shared/lib/apiClient';
import type { PaginatedProperties, Property, PropertyListQuery } from '../types/property.types';

function buildQueryString(query: PropertyListQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.developer) params.set('developer', query.developer);
  if (query.location) params.set('location', query.location);
  if (query.type) params.set('type', query.type);
  if (query.category) params.set('category', query.category);
  if (query.listing) params.set('listing', query.listing);
  if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
  if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));
  if (query.budget) params.set('budget', query.budget);
  if (query.bedrooms) params.set('bedrooms', String(query.bedrooms));
  if (query.bathrooms) params.set('bathrooms', String(query.bathrooms));
  if (query.minArea !== undefined) params.set('minArea', String(query.minArea));
  if (query.maxArea !== undefined) params.set('maxArea', String(query.maxArea));
  if (query.furnishing) params.set('furnishing', query.furnishing);
  if (query.possession) params.set('possession', query.possession);
  if (query.featured) params.set('featured', 'true');
  if (query.luxury) params.set('luxury', 'true');
  if (query.sort) params.set('sort', query.sort);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  return params.toString();
}

export const propertiesApi = {
  list(query: PropertyListQuery = {}, signal?: AbortSignal): Promise<PaginatedProperties> {
    const qs = buildQueryString(query);
    return apiRequest<PaginatedProperties>(qs ? `/properties?${qs}` : '/properties', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },

  getBySlug(slug: string, signal?: AbortSignal): Promise<{ property: Property; similar: Property[] }> {
    return apiRequest<{ property: Property; similar: Property[] }>(
      `/properties/slug/${encodeURIComponent(slug)}`,
      {
        method: 'GET',
        cache: 'no-store',
        signal,
      },
    );
  },
};
