-- =============================================
-- Food & Matcha — Database Schema
-- =============================================

-- Users table (strict 2-user support)
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50) UNIQUE NOT NULL,
  display_name  VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url    VARCHAR(255),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Places from Google
CREATE TABLE IF NOT EXISTS places (
  id              SERIAL PRIMARY KEY,
  google_place_id VARCHAR(255) UNIQUE,
  name            VARCHAR(255) NOT NULL,
  address         TEXT,
  latitude        DECIMAL(10, 8) NOT NULL,
  longitude       DECIMAL(11, 8) NOT NULL,
  category        VARCHAR(50) NOT NULL DEFAULT 'restaurant',
  photo_url       VARCHAR(500),
  google_rating   DECIMAL(2, 1),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- User-Place pivot (isolated lists per user)
CREATE TABLE IF NOT EXISTS user_places (
  id        SERIAL PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_id  INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  list_type VARCHAR(20) NOT NULL CHECK (list_type IN ('wishlist', 'visited')),
  added_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, place_id, list_type)
);

-- Visit records
CREATE TABLE IF NOT EXISTS visits (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_id    INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  visit_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  rating      INTEGER CHECK (rating >= 1 AND rating <= 5),
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Dishes per visit
CREATE TABLE IF NOT EXISTS dishes (
  id          SERIAL PRIMARY KEY,
  visit_id    INTEGER NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  name        VARCHAR(255) NOT NULL,
  rating      INTEGER CHECK (rating >= 1 AND rating <= 5),
  photo_path  VARCHAR(500),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_user_places_user ON user_places(user_id);
CREATE INDEX IF NOT EXISTS idx_user_places_list ON user_places(user_id, list_type);
CREATE INDEX IF NOT EXISTS idx_visits_user ON visits(user_id);
CREATE INDEX IF NOT EXISTS idx_visits_place ON visits(place_id);
CREATE INDEX IF NOT EXISTS idx_dishes_visit ON dishes(visit_id);

-- Seed users (passwords will be hashed by the app seed script)
-- Default password: matcha2024
-- bcrypt hash of 'matcha2024' with 10 rounds
INSERT INTO users (username, display_name, password_hash) VALUES
  ('MBautista', 'M. Bautista', '$2b$10$ctbaLhc33ke1KtPDIpD9A.ge3Cv//xQHCSorO3JKmMYVJyVnN5Gj.'),
  ('Ferssita', 'Ferssita', '$2b$10$ctbaLhc33ke1KtPDIpD9A.ge3Cv//xQHCSorO3JKmMYVJyVnN5Gj.')
ON CONFLICT (username) DO NOTHING;
