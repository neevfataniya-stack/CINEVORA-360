-- CINEVORA 360 — Complete PostgreSQL / Supabase Migration Schema
-- Includes all 29 relational tables, foreign keys, unique constraints, indexes, and RLS policies.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. roles
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name IN ('customer', 'theatre_manager', 'super_admin')),
  description TEXT
);

-- 2. users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. profiles
CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  preferred_city TEXT DEFAULT 'Surat',
  loyalty_points INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. cities
CREATE TABLE IF NOT EXISTS cities (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL DEFAULT 'Gujarat',
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. movie_categories
CREATE TABLE IF NOT EXISTS movie_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

-- 6. movie_languages
CREATE TABLE IF NOT EXISTS movie_languages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE
);

-- 7. movies
CREATE TABLE IF NOT EXISTS movies (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id INTEGER REFERENCES movie_categories(id),
  language_id INTEGER REFERENCES movie_languages(id),
  duration_mins INTEGER NOT NULL CHECK (duration_mins > 30),
  age_rating TEXT NOT NULL,
  rating NUMERIC(3,1) NOT NULL DEFAULT 8.0,
  release_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('now_showing', 'coming_soon', 'archived')),
  formats TEXT[] NOT NULL DEFAULT ARRAY['2D'],
  director TEXT NOT NULL,
  producer TEXT NOT NULL,
  cast_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  poster_url TEXT,
  banner_url TEXT,
  trailer_url TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_movies_status ON movies(status);
CREATE INDEX IF NOT EXISTS idx_movies_slug ON movies(slug);

-- 8. theatres
CREATE TABLE IF NOT EXISTS theatres (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  city_id INTEGER NOT NULL REFERENCES cities(id),
  address TEXT NOT NULL,
  sound_system TEXT NOT NULL,
  formats TEXT[] NOT NULL DEFAULT ARRAY['2D'],
  facilities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  parking_available BOOLEAN NOT NULL DEFAULT TRUE,
  accessible_seating BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. theatre_managers
CREATE TABLE IF NOT EXISTS theatre_managers (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  theatre_id TEXT NOT NULL REFERENCES theatres(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, theatre_id)
);

-- 10. screens
CREATE TABLE IF NOT EXISTS screens (
  id TEXT PRIMARY KEY,
  theatre_id TEXT NOT NULL REFERENCES theatres(id) ON DELETE CASCADE,
  screen_number INTEGER NOT NULL,
  name TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT '2D',
  total_seats INTEGER NOT NULL DEFAULT 150,
  layout_config JSONB NOT NULL,
  UNIQUE(theatre_id, screen_number)
);

-- 11. seats
CREATE TABLE IF NOT EXISTS seats (
  id TEXT PRIMARY KEY,
  screen_id TEXT NOT NULL REFERENCES screens(id) ON DELETE CASCADE,
  row_label TEXT NOT NULL,
  seat_number INTEGER NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('Silver', 'Gold', 'Platinum', 'VIP Recliner')),
  base_price_inr INTEGER NOT NULL,
  UNIQUE(screen_id, row_label, seat_number)
);

-- 12. shows (supports deterministic Asia/Kolkata daily rotation & 7-day advance booking)
CREATE TABLE IF NOT EXISTS shows (
  id TEXT PRIMARY KEY,
  theatre_id TEXT NOT NULL REFERENCES theatres(id) ON DELETE CASCADE,
  screen_id TEXT NOT NULL REFERENCES screens(id) ON DELETE CASCADE,
  movie_id TEXT NOT NULL REFERENCES movies(id),
  show_date DATE NOT NULL,
  start_time TEXT NOT NULL,
  language TEXT NOT NULL,
  format TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'sold_out', 'cancelled')),
  is_manual_override BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(screen_id, show_date, start_time)
);
CREATE INDEX IF NOT EXISTS idx_shows_date_theatre ON shows(show_date, theatre_id);

-- 13. show_seats
CREATE TABLE IF NOT EXISTS show_seats (
  id BIGSERIAL PRIMARY KEY,
  show_id TEXT NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  seat_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'locked', 'booked')),
  price_inr INTEGER NOT NULL,
  UNIQUE(show_id, seat_code)
);

-- 14. seat_locks (5-minute atomic server reservation)
CREATE TABLE IF NOT EXISTS seat_locks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  show_id TEXT NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  seat_code TEXT NOT NULL,
  user_id UUID REFERENCES users(id),
  session_key TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(show_id, seat_code)
);
CREATE INDEX IF NOT EXISTS idx_seat_locks_expires ON seat_locks(expires_at);

-- 15. bookings
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  show_id TEXT NOT NULL REFERENCES shows(id),
  ticket_subtotal_inr INTEGER NOT NULL,
  food_subtotal_inr INTEGER NOT NULL DEFAULT 0,
  convenience_fee_inr INTEGER NOT NULL DEFAULT 0,
  tax_inr INTEGER NOT NULL DEFAULT 0,
  discount_inr INTEGER NOT NULL DEFAULT 0,
  total_payable_inr INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. booking_seats (unique constraint enforces zero double bookings at DB level)
CREATE TABLE IF NOT EXISTS booking_seats (
  id BIGSERIAL PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  show_id TEXT NOT NULL REFERENCES shows(id),
  seat_code TEXT NOT NULL,
  tier TEXT NOT NULL,
  price_inr INTEGER NOT NULL,
  UNIQUE(show_id, seat_code)
);

-- 17. tickets
CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  qr_payload TEXT NOT NULL,
  qr_signature TEXT NOT NULL,
  checked_in BOOLEAN NOT NULL DEFAULT FALSE,
  checked_in_at TIMESTAMPTZ,
  checked_in_by UUID REFERENCES users(id),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. food_products
CREATE TABLE IF NOT EXISTS food_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_inr INTEGER NOT NULL CHECK (price_inr > 0),
  description TEXT NOT NULL,
  is_veg BOOLEAN NOT NULL DEFAULT TRUE,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT
);

-- 19. food_orders
CREATE TABLE IF NOT EXISTS food_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  total_inr INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. food_order_items
CREATE TABLE IF NOT EXISTS food_order_items (
  id BIGSERIAL PRIMARY KEY,
  food_order_id UUID NOT NULL REFERENCES food_orders(id) ON DELETE CASCADE,
  food_product_id TEXT NOT NULL REFERENCES food_products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_inr INTEGER NOT NULL
);

-- 21. payments
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  user_id UUID NOT NULL REFERENCES users(id),
  gateway TEXT NOT NULL DEFAULT 'razorpay_demo',
  method TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('initiated', 'succeeded', 'failed', 'refunded')),
  gateway_signature TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. coupons
CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('flat', 'percent')),
  discount_value INTEGER NOT NULL,
  max_discount_inr INTEGER NOT NULL,
  min_booking_inr INTEGER NOT NULL DEFAULT 0,
  usage_limit INTEGER NOT NULL DEFAULT 1000,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 23. coupon_redemptions
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id BIGSERIAL PRIMARY KEY,
  coupon_id TEXT NOT NULL REFERENCES coupons(id),
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  user_id UUID NOT NULL REFERENCES users(id),
  discount_applied_inr INTEGER NOT NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. reviews
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  movie_id TEXT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  author_name TEXT NOT NULL,
  author_city TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
  comment TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 25. wishlists
CREATE TABLE IF NOT EXISTS wishlists (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  movie_id TEXT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, movie_id)
);

-- 26. notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 27. refunds
CREATE TABLE IF NOT EXISTS refunds (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  payment_id TEXT NOT NULL REFERENCES payments(id),
  user_id UUID NOT NULL REFERENCES users(id),
  amount_inr INTEGER NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'processed', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

-- 28. audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id UUID REFERENCES users(id),
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 29. website_settings
CREATE TABLE IF NOT EXISTS website_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security (RLS) Examples for Supabase deployment
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY bookings_owner_select ON bookings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY notifications_owner_select ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY wishlists_owner_all ON wishlists
  FOR ALL USING (auth.uid() = user_id);
