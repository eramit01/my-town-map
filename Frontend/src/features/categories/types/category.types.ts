export type CategoryIconKey =
  | 'building'
  | 'sparkles'
  | 'trending'
  | 'waves'
  | 'search'
  | 'clock'
  | 'home'
  | 'landmark'
  | 'map_pin';

export interface BrowseCategory {
  id: number;
  title: string;
  subtitle: string;
  icon: CategoryIconKey;
  linkUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface RecentlyViewedProperty {
  id: number;
  slug: string;
  title: string;
  location: string;
  priceLabel: string;
  featuredImage: string;
  viewedAt: string;
}
