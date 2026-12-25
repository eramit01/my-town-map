-- Migration 009: Enterprise Platform Upgrades
-- Adds extended RBAC roles, enterprise property fields + soft delete, hierarchical locations,
-- enhanced CRM lead fields, media library, homepage sections, SEO redirects, and audit logs.

-- 1. Expand user roles to 6 enterprise staff roles + customer
ALTER TABLE users
  MODIFY COLUMN role ENUM(
    'super_admin',
    'admin',
    'sales_manager',
    'agent',
    'content_manager',
    'seo_manager',
    'customer'
  ) NOT NULL DEFAULT 'customer';

-- 2. Extend properties table with enterprise real estate fields, archived status & soft delete
ALTER TABLE properties
  MODIFY COLUMN listing_type ENUM('buy', 'rent', 'lease') NOT NULL DEFAULT 'buy',
  MODIFY COLUMN status ENUM('draft', 'active', 'sold', 'rented', 'archived') NOT NULL DEFAULT 'active',
  ADD COLUMN project_name VARCHAR(160) NULL AFTER title,
  ADD COLUMN developer_name VARCHAR(160) NULL AFTER project_name,
  ADD COLUMN rera_number VARCHAR(80) NULL AFTER developer_name,
  ADD COLUMN country VARCHAR(80) NOT NULL DEFAULT 'India' AFTER location,
  ADD COLUMN state VARCHAR(80) NOT NULL DEFAULT 'Maharashtra' AFTER country,
  ADD COLUMN sector VARCHAR(100) NULL AFTER city,
  ADD COLUMN postal_code VARCHAR(20) NULL AFTER address,
  ADD COLUMN price_on_request TINYINT(1) NOT NULL DEFAULT 0 AFTER price,
  ADD COLUMN maintenance_charges INT UNSIGNED NULL AFTER price_on_request,
  ADD COLUMN booking_amount BIGINT UNSIGNED NULL AFTER maintenance_charges,
  ADD COLUMN is_negotiable TINYINT(1) NOT NULL DEFAULT 1 AFTER booking_amount,
  ADD COLUMN balconies TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER bathrooms,
  ADD COLUMN super_builtup_area INT UNSIGNED NULL AFTER builtup_area,
  ADD COLUMN floor_number VARCHAR(30) NULL AFTER area_unit,
  ADD COLUMN total_floors INT UNSIGNED NULL AFTER floor_number,
  ADD COLUMN facing VARCHAR(40) NULL AFTER parking,
  ADD COLUMN possession_date VARCHAR(60) NULL AFTER possession_status,
  ADD COLUMN highlights_json JSON NULL AFTER amenities_json,
  ADD COLUMN brochure_url VARCHAR(500) NULL AFTER video_url,
  ADD COLUMN virtual_tour_url VARCHAR(500) NULL AFTER brochure_url,
  ADD COLUMN featured_order INT NOT NULL DEFAULT 0 AFTER is_featured,
  ADD COLUMN canonical_url VARCHAR(300) NULL AFTER seo_description,
  ADD COLUMN og_image VARCHAR(500) NULL AFTER canonical_url,
  ADD COLUMN deleted_at TIMESTAMP NULL AFTER updated_at;

-- 3. Extend leads table with enterprise CRM fields & statuses
ALTER TABLE leads
  MODIFY COLUMN source ENUM('website', 'property_enquiry', 'contact_form', 'whatsapp', 'phone', 'social_media', 'manual', 'site_visit') NOT NULL DEFAULT 'website',
  MODIFY COLUMN status ENUM('new', 'contacted', 'qualified', 'interested', 'site_visit_scheduled', 'site_visit_completed', 'negotiation', 'converted', 'lost') NOT NULL DEFAULT 'new',
  ADD COLUMN budget VARCHAR(80) NULL AFTER email,
  ADD COLUMN preferred_location VARCHAR(120) NULL AFTER budget,
  ADD COLUMN priority ENUM('low', 'medium', 'high', 'urgent') NOT NULL DEFAULT 'medium' AFTER status;

-- 4. Hierarchical Locations table
CREATE TABLE IF NOT EXISTS locations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  level ENUM('country', 'state', 'city', 'locality', 'sector', 'landmark') NOT NULL DEFAULT 'locality',
  parent_id INT UNSIGNED NULL,
  description VARCHAR(320) NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_locations_level_active (level, is_active, display_order),
  INDEX idx_locations_parent (parent_id),
  CONSTRAINT fk_locations_parent FOREIGN KEY (parent_id) REFERENCES locations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO locations (id, name, slug, level, parent_id, is_featured, is_active, display_order) VALUES
  (1, 'India', 'india', 'country', NULL, 0, 1, 0),
  (2, 'Maharashtra', 'maharashtra', 'state', 1, 0, 1, 1),
  (3, 'Mumbai', 'mumbai', 'city', 2, 1, 1, 2),
  (4, 'Navi Mumbai', 'navi-mumbai', 'city', 2, 1, 1, 3),
  (5, 'Thane', 'thane', 'city', 2, 1, 1, 4),
  (6, 'KDMC', 'kdmc', 'city', 2, 1, 1, 5),
  (7, 'Bandra', 'bandra', 'locality', 3, 1, 1, 6),
  (8, 'Worli', 'worli', 'locality', 3, 1, 1, 7),
  (9, 'Powai', 'powai', 'locality', 3, 1, 1, 8),
  (10, 'BKC', 'bkc', 'locality', 3, 1, 1, 9);

-- 5. Centralized Media Library
CREATE TABLE IF NOT EXISTS media_library (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  url VARCHAR(500) NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
  folder VARCHAR(60) NOT NULL DEFAULT 'general',
  alt_text VARCHAR(200) NULL,
  uploaded_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_media_folder_created (folder, created_at),
  CONSTRAINT fk_media_uploader FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Homepage Sections Control
CREATE TABLE IF NOT EXISTS homepage_sections (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  section_key VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  subtitle VARCHAR(320) NULL,
  eyebrow VARCHAR(100) NULL,
  cta_label VARCHAR(80) NULL,
  cta_url VARCHAR(300) NULL,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO homepage_sections (section_key, title, subtitle, eyebrow, cta_label, cta_url, is_enabled, display_order) VALUES
  ('browse_categories', 'Browse by Category', 'Curated collections based on what buyers are searching', 'Curated Discovery', 'See All', '/properties', 1, 1),
  ('featured_properties', 'Featured Properties', 'Hand-picked residences and prime commercial assets verified by our team.', 'Curated Portfolio', 'Explore All Listings', '/properties?featured=true', 1, 2),
  ('explore_locations', 'Explore Properties by Location', 'Discover distinctive lifestyles across prime residential enclaves and commercial districts.', 'Prime Neighborhoods', NULL, NULL, 1, 3),
  ('property_categories', 'Property Categories', 'Browse verified inventory by asset class.', 'Browse by Asset Class', NULL, NULL, 1, 4),
  ('why_choose_us', 'Advisory Built on Trust, Discretion & Rigor.', 'We combine verified real estate inventory with seasoned private advisors.', 'The MyTownMap Standard', 'Our Approach', '/about', 1, 5),
  ('luxury_collection', 'Premium & Luxury Residences', 'Bespoke sky penthouses, waterfront villas, and trophy addresses.', 'Private Collection', 'View Luxury Collection', '/properties?luxury=true', 1, 6),
  ('recent_properties', 'Recently Added Properties', 'Fresh verified inventory newly listed on the market.', 'New to Market', 'See Latest Arrivals', '/properties?sort=newest', 1, 7),
  ('testimonials', 'Trusted by Discerning Homeowners & Investors', 'Real stories from buyers, lessees, and institutional clients.', 'Client Stories', NULL, NULL, 1, 8),
  ('lead_cta', 'Looking for an Off-Market Residence or Investment Asset?', 'Share your requirements with a dedicated advisor and receive a tailored shortlist within 24 hours.', 'Private Advisory Consultation', 'Schedule Consultation', '/contact#schedule-visit', 1, 9),
  ('blog_insights', 'Real Estate Insights', 'Market reports, RERA checklists, and neighborhood intelligence.', 'Research & Perspectives', 'Read Journal', '/blog', 1, 10);

-- 7. SEO 301 Redirects
CREATE TABLE IF NOT EXISTS seo_redirects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source_path VARCHAR(300) NOT NULL UNIQUE,
  target_path VARCHAR(500) NOT NULL,
  status_code SMALLINT UNSIGNED NOT NULL DEFAULT 301,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  hits INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. System Audit Logs & Login History
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id INT UNSIGNED NULL,
  actor_name VARCHAR(120) NULL,
  actor_role VARCHAR(40) NULL,
  module VARCHAR(60) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id VARCHAR(60) NULL,
  summary VARCHAR(320) NOT NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_module_created (module, created_at),
  INDEX idx_audit_actor (actor_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Extend blog_posts with tags & og_image
ALTER TABLE blog_posts
  ADD COLUMN tags_json JSON NULL AFTER category,
  ADD COLUMN og_image VARCHAR(500) NULL AFTER seo_description;
