-- Migration 007: Create testimonials, blog_posts, cms_pages, and site_settings tables

CREATE TABLE IF NOT EXISTS testimonials (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(120) NOT NULL,
  client_role VARCHAR(140) NOT NULL,
  location VARCHAR(100) NULL,
  rating TINYINT UNSIGNED NOT NULL DEFAULT 5,
  quote TEXT NOT NULL,
  avatar_url VARCHAR(500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_testimonials_active (is_active, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_posts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(220) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  excerpt VARCHAR(400) NOT NULL,
  content LONGTEXT NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'Market Report',
  cover_image VARCHAR(500) NULL,
  author_name VARCHAR(120) NOT NULL DEFAULT 'MyTownMap Editorial',
  status ENUM('draft', 'published') NOT NULL DEFAULT 'published',
  published_at DATETIME NULL,
  seo_title VARCHAR(180) NULL,
  seo_description VARCHAR(320) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_blog_status_published (status, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cms_pages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  subtitle VARCHAR(320) NULL,
  content LONGTEXT NOT NULL,
  faqs_json JSON NULL,
  seo_title VARCHAR(180) NULL,
  seo_description VARCHAR(320) NULL,
  canonical_url VARCHAR(300) NULL,
  robots_index TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  company_name VARCHAR(140) NOT NULL DEFAULT 'MyTownMap Private Realty',
  tagline VARCHAR(240) NOT NULL DEFAULT 'Curated Luxury Residences & Commercial Landmarks',
  logo_url VARCHAR(500) NULL,
  favicon_url VARCHAR(500) NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '+91 98200 12345',
  whatsapp_number VARCHAR(30) NOT NULL DEFAULT '919820012345',
  email VARCHAR(180) NOT NULL DEFAULT 'advisory@mytownmap.com',
  address VARCHAR(300) NOT NULL DEFAULT 'One BKC, Bandra Kurla Complex, Mumbai 400051',
  office_hours VARCHAR(120) NOT NULL DEFAULT 'Mon - Sun, 9:30 AM - 8:00 PM',
  footer_about TEXT NULL,
  social_links_json JSON NOT NULL,
  seo_default_title VARCHAR(180) NULL,
  seo_default_description VARCHAR(320) NULL,
  og_image_url VARCHAR(500) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO site_settings (
  id, company_name, tagline, phone, whatsapp_number, email, address, office_hours,
  footer_about, social_links_json, seo_default_title, seo_default_description
) VALUES (
  1,
  'MyTownMap Private Realty',
  'Curated Luxury Residences & Commercial Landmarks',
  '+91 98200 12345',
  '919820012345',
  'advisory@mytownmap.com',
  'One BKC, Bandra Kurla Complex, Mumbai 400051',
  'Mon - Sun, 9:30 AM - 8:00 PM',
  'A curated real estate advisory platform connecting discerning buyers, investors, and tenants with verified luxury homes, residential plots, and commercial landmarks.',
  JSON_OBJECT(
    'instagram', 'https://instagram.com',
    'linkedin', 'https://linkedin.com',
    'youtube', 'https://youtube.com',
    'facebook', 'https://facebook.com'
  ),
  'MyTownMap | Premier Luxury Homes & Commercial Real Estate',
  'Discover verified luxury residences, waterfront villas, residential plots, and commercial spaces across Mumbai.'
);
