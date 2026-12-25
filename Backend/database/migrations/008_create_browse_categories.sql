-- Migration 008: Create browse_categories table for Homepage "Browse by Category" section

CREATE TABLE IF NOT EXISTS browse_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  subtitle VARCHAR(100) NOT NULL,
  icon ENUM('building', 'sparkles', 'trending', 'waves', 'search', 'clock', 'home', 'landmark', 'map_pin') NOT NULL DEFAULT 'building',
  link_url VARCHAR(300) NOT NULL DEFAULT '/properties',
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_browse_categories_active (is_active, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO browse_categories (id, title, subtitle, icon, link_url, display_order, is_active) VALUES
  (1, 'High Value in KDMC', '42 listings', 'building', '/properties?location=KDMC', 0, 1),
  (2, 'Best in Thane', '68 listings', 'sparkles', '/properties?location=Thane', 1, 1),
  (3, 'Best Investment', '35 listings', 'trending', '/properties?featured=true', 2, 1),
  (4, 'Mumbai Properties', '124 listings', 'waves', '/properties?location=Mumbai', 3, 1),
  (5, 'Similar Properties', 'Based on search', 'search', '/properties?sort=newest', 4, 1),
  (6, 'Recent Searches', 'Last 5 viewed', 'clock', '/properties', 5, 1)
ON DUPLICATE KEY UPDATE id = id;
