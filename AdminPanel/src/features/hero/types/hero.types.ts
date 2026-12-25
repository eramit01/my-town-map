export const HERO_BACKGROUND_STYLES = ['image', 'midnight', 'emerald', 'slate'] as const;
export type HeroBackgroundStyle = (typeof HERO_BACKGROUND_STYLES)[number];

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

export interface UpdateHeroPayload {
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
}
