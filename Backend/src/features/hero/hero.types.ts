import type { RowDataPacket } from 'mysql2/promise';

export const HERO_BACKGROUND_STYLES = ['midnight', 'emerald', 'slate', 'image'] as const;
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

export interface HeroSettingsRow extends RowDataPacket {
  id: number;
  eyebrow_badge: string | null;
  headline: string;
  subtitle: string;
  search_placeholder: string;
  search_button_label: string;
  background_style: HeroBackgroundStyle;
  background_image_url: string | null;
  show_filters_button: number;
  show_quick_locations: number;
  locations_json: string | string[];
  property_types_json: string | string[];
  budget_ranges_json: string | HeroBudgetOption[];
  updated_at: Date | string;
}

export interface UpdateHeroConfigInput {
  eyebrowBadge?: string | null;
  headline: string;
  subtitle: string;
  searchPlaceholder: string;
  searchButtonLabel: string;
  backgroundStyle: HeroBackgroundStyle;
  backgroundImageUrl?: string | null;
  showFiltersButton: boolean;
  showQuickLocations: boolean;
  locations: string[];
  propertyTypes: string[];
  budgetRanges: HeroBudgetOption[];
}
