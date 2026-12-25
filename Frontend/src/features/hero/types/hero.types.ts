export type HeroBackgroundStyle = 'midnight' | 'emerald' | 'slate' | 'image';

export interface HeroBudgetOption {
  label: string;
  value: string;
}

export interface HeroConfig {
  id: number;
  eyebrowBadge: string | null;
  headline: string;
  subtitle: string;
  searchPlaceholder: string;
  searchButtonLabel: string;
  backgroundStyle: HeroBackgroundStyle;
  backgroundImageUrl: string | null;
  showFiltersButton: boolean;
  showQuickLocations: boolean;
  locations: string[];
  propertyTypes: string[];
  budgetRanges: HeroBudgetOption[];
  updatedAt: string;
}

export interface HeroSearchFilters {
  query: string;
  location: string;
  propertyType: string;
  budget: string;
  listingType: 'all' | 'buy' | 'rent';
  bedrooms: string;
  possession: string;
  verifiedOnly: boolean;
}
