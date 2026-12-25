-- Migration 002: Create hero_settings table for Admin-controlled Homepage Hero & Search Section

CREATE TABLE IF NOT EXISTS hero_settings (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  eyebrow_badge VARCHAR(80) NULL,
  headline VARCHAR(180) NOT NULL,
  subtitle VARCHAR(320) NOT NULL,
  search_placeholder VARCHAR(120) NOT NULL,
  search_button_label VARCHAR(40) NOT NULL DEFAULT 'Search',
  background_style ENUM('midnight', 'emerald', 'slate', 'image') NOT NULL DEFAULT 'image',
  background_image_url VARCHAR(500) NULL,
  show_filters_button TINYINT(1) NOT NULL DEFAULT 1,
  show_quick_locations TINYINT(1) NOT NULL DEFAULT 0,
  locations_json JSON NOT NULL,
  property_types_json JSON NOT NULL,
  budget_ranges_json JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO hero_settings (
  id,
  eyebrow_badge,
  headline,
  subtitle,
  search_placeholder,
  search_button_label,
  background_style,
  background_image_url,
  show_filters_button,
  show_quick_locations,
  locations_json,
  property_types_json,
  budget_ranges_json
) VALUES (
  1,
  'Verified Luxury & Commercial Portfolio',
  'Discover Premier Luxury Homes & Commercial Spaces Across Mumbai',
  'Map your dream home in Bandra, Worli, Powai, BKC, Thane & Navi Mumbai 100% verified.',
  'Search locality, landmark, or project name...',
  'Search',
  'image',
  '/images/hero-real-estate.jpg',
  1,
  1,
  JSON_ARRAY('Bandra', 'Worli', 'Powai', 'BKC', 'Thane', 'Navi Mumbai'),
  JSON_ARRAY('Apartment', 'Villa', 'Residential Plot', 'Commercial Space', 'Penthouse'),
  JSON_ARRAY(
    JSON_OBJECT('label', 'Under ₹50 Lakhs', 'value', '0-5000000'),
    JSON_OBJECT('label', '₹50L – ₹1 Cr', 'value', '5000000-10000000'),
    JSON_OBJECT('label', '₹1 Cr – ₹3 Cr', 'value', '10000000-30000000'),
    JSON_OBJECT('label', '₹3 Cr – ₹7 Cr', 'value', '30000000-70000000'),
    JSON_OBJECT('label', 'Above ₹7 Cr', 'value', '70000000-plus')
  )
);
