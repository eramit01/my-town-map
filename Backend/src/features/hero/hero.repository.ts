import { dbPool } from '../../config/database.js';
import type {
  HeroBudgetOption,
  HeroConfig,
  HeroSettingsRow,
  UpdateHeroConfigInput,
} from './hero.types.js';

export const DEFAULT_HERO_DATA: UpdateHeroConfigInput = {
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
  propertyTypes: ['Apartment', 'Villa', 'Residential Plot', 'Commercial Space', 'Penthouse'],
  budgetRanges: [
    { label: 'Under ₹50 Lakhs', value: '0-5000000' },
    { label: '₹50L – ₹1 Cr', value: '5000000-10000000' },
    { label: '₹1 Cr – ₹3 Cr', value: '10000000-30000000' },
    { label: '₹3 Cr – ₹7 Cr', value: '30000000-70000000' },
    { label: 'Above ₹7 Cr', value: '70000000-plus' },
  ],
};

function parseJsonArray<T>(raw: string | T[], fallback: T[]): T[] {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function mapRowToHeroConfig(row: HeroSettingsRow): HeroConfig {
  const updatedDate = row.updated_at instanceof Date ? row.updated_at : new Date(row.updated_at);
  return {
    id: row.id,
    eyebrowBadge: row.eyebrow_badge,
    headline: row.headline,
    subtitle: row.subtitle,
    searchPlaceholder: row.search_placeholder,
    searchButtonLabel: row.search_button_label,
    backgroundStyle: row.background_style,
    backgroundImageUrl: row.background_image_url,
    showFiltersButton: Boolean(row.show_filters_button),
    showQuickLocations: Boolean(row.show_quick_locations),
    locations: parseJsonArray<string>(row.locations_json, DEFAULT_HERO_DATA.locations),
    propertyTypes: parseJsonArray<string>(row.property_types_json, DEFAULT_HERO_DATA.propertyTypes),
    budgetRanges: parseJsonArray<HeroBudgetOption>(
      row.budget_ranges_json,
      DEFAULT_HERO_DATA.budgetRanges,
    ),
    updatedAt: Number.isNaN(updatedDate.getTime())
      ? new Date().toISOString()
      : updatedDate.toISOString(),
  };
}

export const heroRepository = {
  async findConfig(): Promise<HeroConfig | null> {
    const [rows] = await dbPool.query<HeroSettingsRow[]>(
      `SELECT id, eyebrow_badge, headline, subtitle, search_placeholder, search_button_label,
              background_style, background_image_url, show_filters_button, show_quick_locations,
              locations_json, property_types_json, budget_ranges_json, updated_at
       FROM hero_settings
       WHERE id = 1
       LIMIT 1`,
    );
    const row = rows[0];
    return row ? mapRowToHeroConfig(row) : null;
  },

  async upsertConfig(input: UpdateHeroConfigInput): Promise<HeroConfig> {
    await dbPool.execute(
      `INSERT INTO hero_settings (
        id, eyebrow_badge, headline, subtitle, search_placeholder, search_button_label,
        background_style, background_image_url, show_filters_button, show_quick_locations,
        locations_json, property_types_json, budget_ranges_json
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        eyebrow_badge = VALUES(eyebrow_badge),
        headline = VALUES(headline),
        subtitle = VALUES(subtitle),
        search_placeholder = VALUES(search_placeholder),
        search_button_label = VALUES(search_button_label),
        background_style = VALUES(background_style),
        background_image_url = VALUES(background_image_url),
        show_filters_button = VALUES(show_filters_button),
        show_quick_locations = VALUES(show_quick_locations),
        locations_json = VALUES(locations_json),
        property_types_json = VALUES(property_types_json),
        budget_ranges_json = VALUES(budget_ranges_json)`,
      [
        input.eyebrowBadge ?? null,
        input.headline,
        input.subtitle,
        input.searchPlaceholder,
        input.searchButtonLabel,
        input.backgroundStyle,
        input.backgroundImageUrl ?? null,
        input.showFiltersButton ? 1 : 0,
        input.showQuickLocations ? 1 : 0,
        JSON.stringify(input.locations),
        JSON.stringify(input.propertyTypes),
        JSON.stringify(input.budgetRanges),
      ],
    );

    const saved = await this.findConfig();
    if (!saved) {
      throw new Error('Failed to load updated hero settings');
    }
    return saved;
  },
};
