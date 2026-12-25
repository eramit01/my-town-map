-- Migration 010: Real Estate Rule-Based Chatbot, Lead Scoring & CRM Integration
-- Scope: Buy Property, Rent Property, Commercial Property (Plot/Land excluded)

-- 1. Extend existing CRM leads table with structured chatbot qualification fields
ALTER TABLE leads
  MODIFY COLUMN source ENUM(
    'website',
    'website_chatbot',
    'property_enquiry',
    'contact_form',
    'whatsapp',
    'phone',
    'social_media',
    'manual',
    'site_visit'
  ) NOT NULL DEFAULT 'website',
  ADD COLUMN requirement VARCHAR(40) NULL AFTER preferred_location,
  ADD COLUMN property_category VARCHAR(40) NULL AFTER requirement,
  ADD COLUMN property_type VARCHAR(80) NULL AFTER property_category,
  ADD COLUMN budget_min BIGINT UNSIGNED NULL AFTER property_type,
  ADD COLUMN budget_max BIGINT UNSIGNED NULL AFTER budget_min,
  ADD COLUMN configuration VARCHAR(80) NULL AFTER budget_max,
  ADD COLUMN property_status VARCHAR(60) NULL AFTER configuration,
  ADD COLUMN purpose VARCHAR(60) NULL AFTER property_status,
  ADD COLUMN timeline VARCHAR(60) NULL AFTER purpose,
  ADD COLUMN financing VARCHAR(120) NULL AFTER timeline,
  ADD COLUMN site_visit_requested TINYINT(1) NOT NULL DEFAULT 0 AFTER financing,
  ADD COLUMN lead_score TINYINT UNSIGNED NULL AFTER site_visit_requested,
  ADD COLUMN lead_priority_tier ENUM('Hot', 'Warm', 'Cold') NULL AFTER lead_score,
  ADD COLUMN chatbot_session_id VARCHAR(64) NULL AFTER lead_priority_tier,
  ADD COLUMN consent_recorded TINYINT(1) NOT NULL DEFAULT 0 AFTER chatbot_session_id,
  ADD COLUMN preferred_contact_method VARCHAR(20) NULL AFTER consent_recorded,
  ADD COLUMN additional_requirements_json JSON NULL AFTER preferred_contact_method;

-- 2. Chatbot Global Configuration (Singleton id = 1)
CREATE TABLE IF NOT EXISTS chatbot_configs (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  bot_name VARCHAR(80) NOT NULL DEFAULT 'Property Assistant',
  welcome_message TEXT NOT NULL,
  privacy_notice VARCHAR(500) NOT NULL,
  whatsapp_enabled TINYINT(1) NOT NULL DEFAULT 1,
  auto_assign_agent TINYINT(1) NOT NULL DEFAULT 1,
  default_agent_id INT UNSIGNED NULL,
  scoring_rules_json JSON NOT NULL,
  budget_ranges_json JSON NOT NULL,
  locations_json JSON NOT NULL,
  time_slots_json JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Database-Driven Chatbot Questions
CREATE TABLE IF NOT EXISTS chatbot_questions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_key VARCHAR(80) NOT NULL UNIQUE,
  prompt_text VARCHAR(400) NOT NULL,
  step_order INT NOT NULL DEFAULT 0,
  input_type ENUM(
    'single_choice',
    'multi_choice',
    'location_picker',
    'budget_picker',
    'text',
    'additional_requirements'
  ) NOT NULL DEFAULT 'single_choice',
  is_required TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  applies_to VARCHAR(40) NOT NULL DEFAULT 'all',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_chatbot_q_order (step_order, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Database-Driven Question Options
CREATE TABLE IF NOT EXISTS chatbot_options (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_id INT UNSIGNED NOT NULL,
  label VARCHAR(140) NOT NULL,
  value VARCHAR(140) NOT NULL,
  description VARCHAR(240) NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  meta_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chatbot_opt_q (question_id, display_order),
  CONSTRAINT fk_chatbot_opt_question FOREIGN KEY (question_id) REFERENCES chatbot_questions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Database-Driven Conditional Branching Rules
CREATE TABLE IF NOT EXISTS chatbot_rules (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_key VARCHAR(80) NOT NULL,
  condition_field VARCHAR(80) NOT NULL,
  condition_operator ENUM('equals', 'in', 'not_equals', 'always') NOT NULL DEFAULT 'equals',
  condition_value VARCHAR(240) NOT NULL DEFAULT '',
  next_question_key VARCHAR(80) NOT NULL,
  priority INT NOT NULL DEFAULT 10,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chatbot_rules_q (question_key, priority, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Chatbot Sessions
CREATE TABLE IF NOT EXISTS chatbot_sessions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_uuid VARCHAR(64) NOT NULL UNIQUE,
  current_step VARCHAR(80) NOT NULL DEFAULT 'requirement',
  status ENUM('active', 'completed', 'abandoned') NOT NULL DEFAULT 'active',
  answers_json JSON NOT NULL,
  matched_property_ids_json JSON NULL,
  lead_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_chatbot_sess_status (status, created_at),
  INDEX idx_chatbot_sess_lead (lead_id),
  CONSTRAINT fk_chatbot_sess_lead FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Chatbot Answer & Transcript History
CREATE TABLE IF NOT EXISTS chatbot_answers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id INT UNSIGNED NOT NULL,
  question_key VARCHAR(80) NOT NULL,
  question_text VARCHAR(400) NOT NULL,
  answer_text VARCHAR(500) NOT NULL,
  answer_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chatbot_ans_sess (session_id, created_at),
  CONSTRAINT fk_chatbot_ans_session FOREIGN KEY (session_id) REFERENCES chatbot_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Lead Qualification Score Breakdown
CREATE TABLE IF NOT EXISTS chatbot_lead_scores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lead_id INT UNSIGNED NOT NULL UNIQUE,
  session_id INT UNSIGNED NULL,
  raw_score SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  max_score SMALLINT UNSIGNED NOT NULL DEFAULT 90,
  normalized_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
  priority_tier ENUM('Hot', 'Warm', 'Cold') NOT NULL DEFAULT 'Cold',
  breakdown_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_chatbot_score_lead FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  CONSTRAINT fk_chatbot_score_session FOREIGN KEY (session_id) REFERENCES chatbot_sessions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Seed Default Chatbot Configuration (Idempotent)
INSERT IGNORE INTO chatbot_configs (
  id,
  is_enabled,
  bot_name,
  welcome_message,
  privacy_notice,
  whatsapp_enabled,
  auto_assign_agent,
  scoring_rules_json,
  budget_ranges_json,
  locations_json,
  time_slots_json
) VALUES (
  1,
  1,
  'Property Assistant',
  'Hi! Welcome to (Company Name).\n\nLooking for your dream property? I''m here to help you find the right property based on your budget, preferred location and requirements.\n\nWhat are you looking for today?',
  'By submitting, you consent to receive property recommendations, callbacks, or WhatsApp updates from our advisory team regarding this enquiry.',
  1,
  1,
  '{
    "timelineImmediately": 25,
    "timeline15Days": 20,
    "timeline1Month": 15,
    "budgetMatchesInventory": 20,
    "siteVisitReady": 20,
    "validPhoneAndConsent": 15,
    "locationAndConfigSpecified": 10,
    "hotThreshold": 70,
    "warmThreshold": 40
  }',
  '{
    "buy_residential": [
      {"label": "Below ₹25 Lakhs", "value": "0-2500000", "min": 0, "max": 2500000},
      {"label": "₹25–50 Lakhs", "value": "2500000-5000000", "min": 2500000, "max": 5000000},
      {"label": "₹50–75 Lakhs", "value": "5000000-7500000", "min": 5000000, "max": 7500000},
      {"label": "₹75 Lakhs–₹1 Crore", "value": "7500000-10000000", "min": 7500000, "max": 10000000},
      {"label": "₹1–2 Crore", "value": "10000000-20000000", "min": 10000000, "max": 20000000},
      {"label": "Above ₹2 Crore", "value": "20000000-plus", "min": 20000000, "max": null},
      {"label": "Not Decided", "value": "not_decided", "min": null, "max": null}
    ],
    "rent_residential": [
      {"label": "Below ₹10,000/month", "value": "0-10000", "min": 0, "max": 10000},
      {"label": "₹10,000–20,000/month", "value": "10000-20000", "min": 10000, "max": 20000},
      {"label": "₹20,000–30,000/month", "value": "20000-30000", "min": 20000, "max": 30000},
      {"label": "₹30,000–50,000/month", "value": "30000-50000", "min": 30000, "max": 50000},
      {"label": "Above ₹50,000/month", "value": "50000-plus", "min": 50000, "max": null},
      {"label": "Not Decided", "value": "not_decided", "min": null, "max": null}
    ],
    "buy_commercial": [
      {"label": "Below ₹50 Lakhs", "value": "0-5000000", "min": 0, "max": 5000000},
      {"label": "₹50 Lakhs–₹1 Crore", "value": "5000000-10000000", "min": 5000000, "max": 10000000},
      {"label": "₹1–3 Crore", "value": "10000000-30000000", "min": 10000000, "max": 30000000},
      {"label": "₹3–5 Crore", "value": "30000000-50000000", "min": 30000000, "max": 50000000},
      {"label": "Above ₹5 Crore", "value": "50000000-plus", "min": 50000000, "max": null},
      {"label": "Not Decided", "value": "not_decided", "min": null, "max": null}
    ],
    "rent_commercial": [
      {"label": "Below ₹25,000/month", "value": "0-25000", "min": 0, "max": 25000},
      {"label": "₹25,000–50,000/month", "value": "25000-50000", "min": 25000, "max": 50000},
      {"label": "₹50,000–1 Lakh/month", "value": "50000-100000", "min": 50000, "max": 100000},
      {"label": "₹1–3 Lakh/month", "value": "100000-300000", "min": 100000, "max": 300000},
      {"label": "Above ₹3 Lakh/month", "value": "300000-plus", "min": 300000, "max": null},
      {"label": "Not Decided", "value": "not_decided", "min": null, "max": null}
    ]
  }',
  '{
    "cities": ["Navi Mumbai", "Mumbai", "Thane", "Pune", "Other Location"],
    "subLocalities": {
      "Navi Mumbai": ["Kharghar", "Panvel", "Belapur", "Nerul", "Vashi", "Seawoods", "Kamothe", "Ulwe", "Airoli", "Ghansoli", "Sanpada", "Other"],
      "Mumbai": ["Bandra", "Worli", "Powai", "BKC", "Andheri", "Juhu", "Lower Parel", "Malad", "Other"],
      "Thane": ["Ghodbunder Road", "Majiwada", "Hiranandani Estate", "Pokhran Road", "Kolshet", "Other"],
      "Pune": ["Baner", "Hinjewadi", "Kharadi", "Wakad", "Koregaon Park", "Other"]
    }
  }',
  '["10 AM – 12 PM", "12 PM – 2 PM", "2 PM – 4 PM", "4 PM – 6 PM"]'
);

-- 10. Seed Database-Driven Questions (18 structured steps, Plot/Land excluded)
INSERT IGNORE INTO chatbot_questions (id, question_key, prompt_text, step_order, input_type, is_required, is_active, applies_to) VALUES
  (1,  'requirement',            'What are you looking for today?',                                                    1,  'single_choice',           1, 1, 'all'),
  (2,  'property_type_buy',      'What type of residential property are you looking for?',                             2,  'single_choice',           1, 1, 'buy'),
  (3,  'property_type_rent',     'What type of property do you want to rent?',                                         2,  'single_choice',           1, 1, 'rent'),
  (4,  'property_type_commercial','What type of commercial property are you interested in?',                           2,  'single_choice',           1, 1, 'commercial'),
  (5,  'commercial_intent',      'Are you looking to buy or rent a commercial property?',                              3,  'single_choice',           1, 1, 'commercial'),
  (6,  'location',               'Which location(s) would you prefer? You can select multiple.',                       4,  'location_picker',         1, 1, 'all'),
  (7,  'budget',                 'What is your preferred budget?',                                                     5,  'budget_picker',           1, 1, 'all'),
  (8,  'config_residential',     'How many bedrooms are you looking for?',                                             6,  'single_choice',           1, 1, 'residential'),
  (9,  'config_commercial',      'What approximate area do you require?',                                              6,  'single_choice',           1, 1, 'commercial'),
  (10, 'purpose_residential',    'What is the primary purpose of this property?',                                      7,  'single_choice',           1, 1, 'residential'),
  (11, 'purpose_commercial',     'What is the primary purpose of this commercial space?',                              7,  'single_choice',           1, 1, 'commercial'),
  (12, 'status_buy',             'What is your preferred property status?',                                            8,  'single_choice',           1, 1, 'buy_any'),
  (13, 'move_in_rent',           'When do you need the property?',                                                     8,  'single_choice',           1, 1, 'rent_any'),
  (14, 'timeline',               'When are you planning to finalize your property?',                                   9,  'single_choice',           1, 1, 'all'),
  (15, 'financing',              'How are you planning to finance your property?',                                     10, 'single_choice',           1, 1, 'buy_any'),
  (16, 'loan_approval',          'Have you already received loan approval?',                                           11, 'single_choice',           1, 1, 'buy_any'),
  (17, 'additional_residential', 'Any additional preferences? (Optional — select all that apply or Skip)',             12, 'additional_requirements', 0, 1, 'residential'),
  (18, 'additional_commercial',  'Any additional commercial requirements? (Optional — select all that apply or Skip)', 12, 'additional_requirements', 0, 1, 'commercial');

-- 11. Seed Options for all 18 Questions
INSERT IGNORE INTO chatbot_options (id, question_id, label, value, description, display_order, is_active) VALUES
  -- Q1: Requirement
  (1,   1, 'Buy a Property',           'buy',        'Find a property to purchase.',              1, 1),
  (2,   1, 'Rent a Property',          'rent',       'Find a property for rental.',               2, 1),
  (3,   1, 'Commercial Property',      'commercial', 'Find office, shop or commercial space.',    3, 1),
  -- Q2: Buy Residential Types
  (11,  2, 'Apartment / Flat',         'Apartment',         NULL, 1, 1),
  (12,  2, 'Independent House',        'Independent House', NULL, 2, 1),
  (13,  2, 'Villa',                    'Villa',             NULL, 3, 1),
  (14,  2, 'Builder Floor',            'Builder Floor',     NULL, 4, 1),
  (15,  2, 'Not Decided Yet',          'Not Decided Yet',   NULL, 5, 1),
  -- Q3: Rent Residential Types
  (21,  3, 'Apartment / Flat',         'Apartment',                 NULL, 1, 1),
  (22,  3, 'Independent House',        'Independent House',         NULL, 2, 1),
  (23,  3, 'PG / Shared Accommodation','PG / Shared Accommodation', NULL, 3, 1),
  (24,  3, 'Not Decided Yet',          'Not Decided Yet',           NULL, 4, 1),
  -- Q4: Commercial Types
  (31,  4, 'Office Space',             'Office Space',     NULL, 1, 1),
  (32,  4, 'Retail Shop',              'Retail Shop',      NULL, 2, 1),
  (33,  4, 'Showroom',                 'Showroom',         NULL, 3, 1),
  (34,  4, 'Warehouse',                'Warehouse',        NULL, 4, 1),
  (35,  4, 'Industrial Space',         'Industrial Space', NULL, 5, 1),
  (36,  4, 'Other Commercial Space',   'Commercial',       NULL, 6, 1),
  -- Q5: Commercial Buy or Rent
  (41,  5, 'Buy Commercial Property',  'buy_commercial',   NULL, 1, 1),
  (42,  5, 'Rent Commercial Property', 'rent_commercial',  NULL, 2, 1),
  -- Q8: Residential Configuration
  (51,  8, '1 RK',          '1 RK',          NULL, 1, 1),
  (52,  8, '1 BHK',         '1 BHK',         NULL, 2, 1),
  (53,  8, '2 BHK',         '2 BHK',         NULL, 3, 1),
  (54,  8, '3 BHK',         '3 BHK',         NULL, 4, 1),
  (55,  8, '4 BHK+',        '4 BHK+',        NULL, 5, 1),
  (56,  8, 'No Preference', 'No Preference', NULL, 6, 1),
  -- Q9: Commercial Area
  (61,  9, 'Below 500 sq. ft.',     'Below 500 sq. ft.',     NULL, 1, 1),
  (62,  9, '500–1,000 sq. ft.',     '500–1,000 sq. ft.',     NULL, 2, 1),
  (63,  9, '1,000–2,000 sq. ft.',   '1,000–2,000 sq. ft.',   NULL, 3, 1),
  (64,  9, '2,000–5,000 sq. ft.',   '2,000–5,000 sq. ft.',   NULL, 4, 1),
  (65,  9, 'Above 5,000 sq. ft.',   'Above 5,000 sq. ft.',   NULL, 5, 1),
  (66,  9, 'Custom Requirement',    'Custom Requirement',    NULL, 6, 1),
  -- Q10: Purpose Residential
  (71, 10, 'Self Use',          'Self Use',          NULL, 1, 1),
  (72, 10, 'Investment',        'Investment',        NULL, 2, 1),
  (73, 10, 'Rental Income',     'Rental Income',     NULL, 3, 1),
  (74, 10, 'Buying for Family', 'Buying for Family', NULL, 4, 1),
  (75, 10, 'Other',             'Other',             NULL, 5, 1),
  -- Q11: Purpose Commercial
  (81, 11, 'Own Business',       'Own Business',       NULL, 1, 1),
  (82, 11, 'Business Expansion', 'Business Expansion', NULL, 2, 1),
  (83, 11, 'Investment',         'Investment',         NULL, 3, 1),
  (84, 11, 'Rental Income',      'Rental Income',      NULL, 4, 1),
  (85, 11, 'Other',              'Other',              NULL, 5, 1),
  -- Q12: Property Status (Buy)
  (91, 12, 'Ready to Move',      'Ready to Move',      NULL, 1, 1),
  (92, 12, 'Under Construction', 'Under Construction', NULL, 2, 1),
  (93, 12, 'New Launch',         'New Launch',         NULL, 3, 1),
  (94, 12, 'Resale Property',    'Resale Property',    NULL, 4, 1),
  (95, 12, 'No Preference',      'No Preference',      NULL, 5, 1),
  -- Q13: Move-in (Rent)
  (101, 13, 'Immediately',     'Immediately',     NULL, 1, 1),
  (102, 13, 'Within 15 Days',  'Within 15 Days',  NULL, 2, 1),
  (103, 13, 'Within 1 Month',  'Within 1 Month',  NULL, 3, 1),
  (104, 13, 'Within 3 Months', 'Within 3 Months', NULL, 4, 1),
  (105, 13, 'Flexible',        'Flexible',        NULL, 5, 1),
  -- Q14: Timeline
  (111, 14, 'Immediately',     'Immediately',     NULL, 1, 1),
  (112, 14, 'Within 15 Days',  'Within 15 Days',  NULL, 2, 1),
  (113, 14, 'Within 1 Month',  'Within 1 Month',  NULL, 3, 1),
  (114, 14, 'Within 3 Months', 'Within 3 Months', NULL, 4, 1),
  (115, 14, 'Within 6 Months', 'Within 6 Months', NULL, 5, 1),
  (116, 14, 'Just Exploring',  'Just Exploring',  NULL, 6, 1),
  -- Q15: Financing
  (121, 15, 'Home Loan / Bank Loan', 'Home Loan / Bank Loan', NULL, 1, 1),
  (122, 15, 'Self Funded',           'Self Funded',           NULL, 2, 1),
  (123, 15, 'Combination of Both',   'Combination of Both',   NULL, 3, 1),
  (124, 15, 'Not Decided Yet',       'Not Decided Yet',       NULL, 4, 1),
  -- Q16: Loan Approval
  (131, 16, 'Yes, Loan Approved',     'Yes, Loan Approved',     NULL, 1, 1),
  (132, 16, 'Application in Progress','Application in Progress',NULL, 2, 1),
  (133, 16, 'Not Applied Yet',        'Not Applied Yet',        NULL, 3, 1),
  (134, 16, 'Need Assistance',        'Need Assistance',        NULL, 4, 1),
  -- Q17: Additional Residential
  (141, 17, 'Parking Required',             'Parking Required',             NULL, 1, 1),
  (142, 17, 'Fully Furnished',              'Fully Furnished',              NULL, 2, 1),
  (143, 17, 'Semi-Furnished',               'Semi-Furnished',               NULL, 3, 1),
  (144, 17, 'Unfurnished',                  'Unfurnished',                  NULL, 4, 1),
  (145, 17, 'Higher Floor Preferred',       'Higher Floor Preferred',       NULL, 5, 1),
  (146, 17, 'Gated Society Required',       'Gated Society Required',       NULL, 6, 1),
  (147, 17, 'Near Railway / Metro Station', 'Near Railway / Metro Station', NULL, 7, 1),
  (148, 17, 'Clubhouse & Pool Amenities',   'Clubhouse & Pool Amenities',   NULL, 8, 1),
  -- Q18: Additional Commercial
  (151, 18, 'Parking Required',             'Parking Required',             NULL, 1, 1),
  (152, 18, 'Road Facing Required',         'Road Facing Required',         NULL, 2, 1),
  (153, 18, 'Furnished / Warm Shell',       'Furnished / Warm Shell',       NULL, 3, 1),
  (154, 18, '100% Power Backup',            '100% Power Backup',            NULL, 4, 1),
  (155, 18, 'Lift Availability',            'Lift Availability',            NULL, 5, 1),
  (156, 18, 'Main Road / Commercial Complex','Main Road / Commercial Complex',NULL, 6, 1);

-- 12. Seed Default Conditional Branching Rules
INSERT IGNORE INTO chatbot_rules (id, question_key, condition_field, condition_operator, condition_value, next_question_key, priority, is_active) VALUES
  (1,  'requirement',            'requirement',      'equals', 'buy',                            'property_type_buy',        1, 1),
  (2,  'requirement',            'requirement',      'equals', 'rent',                           'property_type_rent',       2, 1),
  (3,  'requirement',            'requirement',      'equals', 'commercial',                     'property_type_commercial', 3, 1),
  (4,  'property_type_commercial','requirement',     'always', '',                               'commercial_intent',        1, 1),
  (5,  'commercial_intent',      'commercialIntent', 'always', '',                               'location',                 1, 1),
  (6,  'financing',              'financing',        'in',     'Home Loan / Bank Loan,Combination of Both', 'loan_approval',   1, 1);
