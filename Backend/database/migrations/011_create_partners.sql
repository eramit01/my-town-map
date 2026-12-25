-- Migration 011: Developer Partners Showcase
CREATE TABLE IF NOT EXISTS partners (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  developer_query VARCHAR(120) NOT NULL,
  logo_url VARCHAR(500) NOT NULL,
  row_group TINYINT UNSIGNED NOT NULL DEFAULT 1,
  tagline VARCHAR(200) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_partners_active_order (is_active, row_group, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO partners (id, name, slug, developer_query, logo_url, row_group, tagline, is_active, display_order) VALUES
  (1,  'Godrej Properties', 'godrej-properties', 'Godrej',    '/images/PartnersLogo/godreylogo.png',    1, 'Trusted National Developer',     1, 1),
  (2,  'Kalpataru',         'kalpataru',         'Kalpataru', '/images/PartnersLogo/kalpa_taru.png',    1, 'Iconic Residences & Townships',  1, 2),
  (3,  'Lodha Group',       'lodha-group',       'Lodha',     '/images/PartnersLogo/lodha_logo.png',    1, 'Luxury Skyscrapers & Estates',   1, 3),
  (4,  'Paradise Group',    'paradise-group',    'Paradise',  '/images/PartnersLogo/paradisegroup.png', 1, 'Navi Mumbai Landmark Homes',     1, 4),
  (5,  'Runwal Group',      'runwal-group',      'Runwal',    '/images/PartnersLogo/ranwal.jpg',        1, 'Premier Integrated Communities', 1, 5),
  (6,  'Raymond Realty',    'raymond-realty',    'Raymond',   '/images/PartnersLogo/raymondlogo.png',   2, 'Fine Living Residences',         1, 6),
  (7,  'Regency Group',     'regency-group',     'Regency',   '/images/PartnersLogo/regencygroup.png',  2, 'KDMC & Thane Masterpieces',      1, 7),
  (8,  'Rustomjee',         'rustomjee',         'Rustomjee', '/images/PartnersLogo/rustomjee.png',     2, 'Thoughtful Urban Living',        1, 8),
  (9,  'Sunraj Group',      'sunraj-group',      'Sunraj',    '/images/PartnersLogo/sunraj.png',        2, 'Quality Residential Spaces',     1, 9),
  (10, 'Venus Sky City',    'venus-sky-city',    'Venus',     '/images/PartnersLogo/venusskkycity.png', 2, 'Modern Township Living',         1, 10);
