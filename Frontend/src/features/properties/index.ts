export { PropertyCard } from './components/PropertyCard';
export { HomepagePropertySections } from './components/HomepagePropertySections';
export { PropertiesExplorer } from './components/PropertiesExplorer';
export { PropertyDetailView } from './components/PropertyDetailView';
export { propertiesApi } from './api/properties.api';
export { FALLBACK_PROPERTIES } from './data/fallbackProperties';
export { formatInrPrice, formatArea } from './utils/formatPrice';
export type {
  ListingType,
  Property,
  PropertyListQuery,
  PaginatedProperties,
  PropertyStatus,
  PropertyMediaItem,
  NearbyFacility,
} from './types/property.types';
