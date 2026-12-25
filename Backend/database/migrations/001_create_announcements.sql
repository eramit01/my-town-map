-- Migration 001: Create announcements table for Top Header Announcement Bar

CREATE TABLE IF NOT EXISTS announcements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  message VARCHAR(280) NOT NULL,
  badge VARCHAR(40) NULL,
  link_url VARCHAR(500) NULL,
  link_label VARCHAR(60) NULL,
  variant ENUM('info', 'success', 'warning', 'urgent', 'promo') NOT NULL DEFAULT 'info',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_announcements_active_order (is_active, display_order, created_at),
  INDEX idx_announcements_schedule (starts_at, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
