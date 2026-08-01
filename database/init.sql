-- =============================================================================
-- FOOD & MATCHA - INITIAL SQL SCHEMA (PostgreSQL)
-- Tracker gastronómico privado exclusivo para 2 usuarios
-- =============================================================================

-- 1. TABLA: users (Solo 2 perfiles privados)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    avatar_url VARCHAR(255),
    role VARCHAR(50) DEFAULT 'partner',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. TABLA: places (Lugares y cafeterías sincronizados con Google Places API)
CREATE TABLE IF NOT EXISTS places (
    place_id VARCHAR(128) PRIMARY KEY, -- Google Place ID o ID interno
    name VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('restaurant', 'cafe', 'bakery', 'dessert', 'other')),
    address VARCHAR(255),
    google_rating DECIMAL(3, 2) DEFAULT 0.00,
    photo_reference VARCHAR(512),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABLA: user_places (Tabla pivote para estado Wishlist / Visited por usuario)
CREATE TABLE IF NOT EXISTS user_places (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    place_id VARCHAR(128) NOT NULL REFERENCES places(place_id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('wishlist', 'visited')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, place_id)
);

-- 4. TABLA: visits (Registro de visitas realizadas con fecha y calificación general)
CREATE TABLE IF NOT EXISTS visits (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    place_id VARCHAR(128) NOT NULL REFERENCES places(place_id) ON DELETE CASCADE,
    visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    overall_rating INTEGER NOT NULL CHECK (overall_rating >= 1 AND overall_rating <= 5),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. TABLA: dishes (Platillos degustados durante cada visita con foto)
CREATE TABLE IF NOT EXISTS dishes (
    id SERIAL PRIMARY KEY,
    visit_id INTEGER NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
    dish_name VARCHAR(150) NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    photo_path VARCHAR(255), -- Ruta interna en volumen de Docker /app/public/uploads
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- ÍNDICES PARA OPTIMIZAR GEOLOCALIZACIÓN Y CONSULTAS
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_places_coordinates ON places(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_places_google_rating ON places(google_rating);
CREATE INDEX IF NOT EXISTS idx_user_places_status ON user_places(user_id, status);
CREATE INDEX IF NOT EXISTS idx_visits_place ON visits(place_id);
CREATE INDEX IF NOT EXISTS idx_dishes_visit ON dishes(visit_id);

-- =============================================================================
-- DATOS SEMILLA (SEED DATA - 2 USUARIOS Y LUGARES DE PRUEBA)
-- =============================================================================

-- Insertar los 2 perfiles exclusivos de usuarios
INSERT INTO users (id, name, email, avatar_url, role)
VALUES 
    (1, 'Alex', 'alex@foodandmatcha.priv', '/avatars/alex.png', 'owner_1'),
    (2, 'Sam', 'sam@foodandmatcha.priv', '/avatars/sam.png', 'owner_2')
ON CONFLICT (email) DO NOTHING;

-- Reiniciar la secuencia del ID de usuario
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- Insertar lugares emblemáticos de matcha y comida para probar el Radar GPS
INSERT INTO places (place_id, name, latitude, longitude, category, address, google_rating)
VALUES 
    ('ChIJ_matcha_bar_1', 'Midori Matcha Bar & Patisserie', 19.4205, -99.1620, 'cafe', 'Colonia Roma Norte, Av. México 45', 4.85),
    ('ChIJ_matcha_cafe_2', 'Kyoto Silent Tea Room', 19.4180, -99.1580, 'cafe', 'Av. Álvaro Obregón 120, CDMX', 4.70),
    ('ChIJ_bakery_3', 'Lumière Artisan Bakery', 19.4225, -99.1650, 'bakery', 'Calle Colima 230, Roma Norte', 4.60),
    ('ChIJ_restaurant_4', 'Sakura Izakaya & Desserts', 19.4160, -99.1600, 'restaurant', 'Calle Orizaba 88, CDMX', 4.90),
    ('ChIJ_cafe_5', 'Tonic Matcha & Coffee', 19.4190, -99.1680, 'cafe', 'Calle Tabasco 150, CDMX', 4.40)
ON CONFLICT (place_id) DO NOTHING;

-- Asignar estados en user_places (Wishlist para probar el gesto Swipe Left y pines verdes en mapa)
INSERT INTO user_places (user_id, place_id, status)
VALUES 
    (1, 'ChIJ_matcha_bar_1', 'wishlist'),
    (1, 'ChIJ_matcha_cafe_2', 'wishlist'),
    (1, 'ChIJ_bakery_3', 'visited'),
    (2, 'ChIJ_matcha_bar_1', 'wishlist'),
    (2, 'ChIJ_restaurant_4', 'wishlist')
ON CONFLICT (user_id, place_id) DO NOTHING;

-- Insertar una visita de ejemplo con sus platillos y calificaciones
INSERT INTO visits (id, user_id, place_id, visit_date, overall_rating, notes)
VALUES 
    (1, 1, 'ChIJ_bakery_3', CURRENT_DATE - INTERVAL '3 days', 5, 'El croissant rellenable de crema de matcha estaba espectacular. Ambiente muy tranquilo para tomar fotos.')
ON CONFLICT (id) DO NOTHING;

SELECT setval('visits_id_seq', (SELECT MAX(id) FROM visits));

INSERT INTO dishes (visit_id, dish_name, rating, photo_path)
VALUES 
    (1, 'Croissant de Matcha Ceremonial', 5, '/uploads/sample_matcha_croissant.jpg'),
    (1, 'Iced Matcha Latte con Leche de Avena', 5, '/uploads/sample_iced_matcha.jpg')
ON CONFLICT DO NOTHING;
