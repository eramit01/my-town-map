import type { HeroConfig } from '../types/hero.types';

export const DEFAULT_HERO_CONFIG: HeroConfig = {
  id: 1,
  eyebrowBadge: 'Verified Luxury & Commercial Portfolio',
  headline: 'Discover Premier Luxury Homes & Commercial Spaces Across Mumbai',
  subtitle:
    'Map your dream home in Bandra, Worli, Powai, BKC, Thane & Navi Mumbai 100% verified.',
  searchPlaceholder: 'Search locality, landmark, or project name...',
  searchButtonLabel: 'Search',
  backgroundStyle: 'image',
  backgroundImageUrl: '/images/hero-real-estate.jpg',
  showFiltersButton: true,
  showQuickLocations: true,
  locations: ['Bandra', 'Worli', 'Powai', 'BKC', 'Thane', 'Navi Mumbai'],
  propertyTypes: ['Apartment', 'Villa', 'Penthouse', 'Residential Plot', 'Commercial Space'],
  budgetRanges: [
    { label: 'Under ₹50 Lakhs', value: '0-5000000' },
    { label: '₹50L – ₹1 Cr', value: '5000000-10000000' },
    { label: '₹1 Cr – ₹3 Cr', value: '10000000-30000000' },
    { label: '₹3 Cr – ₹7 Cr', value: '30000000-70000000' },
    { label: 'Above ₹7 Cr', value: '70000000-plus' },
  ],
  updatedAt: new Date(0).toISOString(),
};
