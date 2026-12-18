-- Susi Bakery — initial schema
-- Money is stored as integer rupiah. Timestamps are timestamptz (UTC); the app shows them in WIB.

CREATE TABLE categories (
  id          serial PRIMARY KEY,
  slug        text NOT NULL UNIQUE,
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  lead_days   int  NOT NULL DEFAULT 1 CHECK (lead_days >= 0),
  is_seasonal boolean NOT NULL DEFAULT false,
  sort        int  NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id               serial PRIMARY KEY,
  category_id      int  NOT NULL REFERENCES categories(id),
  slug             text NOT NULL UNIQUE,
  name             text NOT NULL,
  description      text NOT NULL DEFAULT '',
  unit_note        text NOT NULL DEFAULT '',          -- e.g. "Per biji", "Toples 500 g · 250 g"
  photo_url        text NOT NULL DEFAULT '',
  min_qty          int  NOT NULL DEFAULT 1 CHECK (min_qty >= 1),
  is_sold_out      boolean NOT NULL DEFAULT false,
  price_on_request boolean NOT NULL DEFAULT false,    -- "Harga via WhatsApp": shown, cannot be added to cart
  is_featured      boolean NOT NULL DEFAULT false,
  is_active        boolean NOT NULL DEFAULT true,
  sort             int  NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_category_idx ON products(category_id, sort);

CREATE TABLE product_variants (
  id         serial PRIMARY KEY,
  product_id int  NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label      text NOT NULL,                           -- "500 g", "250 g", "Besar", "Default"
  price      int  NOT NULL CHECK (price >= 0),
  sort       int  NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true
);
CREATE INDEX product_variants_product_idx ON product_variants(product_id, sort);

-- Hampers contents: a bundle product's variant is made of other variants
CREATE TABLE bundle_items (
  bundle_variant_id int NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  item_variant_id   int NOT NULL REFERENCES product_variants(id),
  qty               int NOT NULL CHECK (qty > 0),
  PRIMARY KEY (bundle_variant_id, item_variant_id)
);

CREATE TABLE delivery_zones (
  id        serial PRIMARY KEY,
  name      text NOT NULL,
  fee       int  NOT NULL CHECK (fee >= 0),
  is_active boolean NOT NULL DEFAULT true,
  sort      int  NOT NULL DEFAULT 0
);

CREATE TABLE time_slots (
  id         serial PRIMARY KEY,
  label      text NOT NULL,                           -- "Pagi"
  start_time time NOT NULL,
  end_time   time NOT NULL,
  cap        int,                                      -- max orders per date; NULL = unlimited
  is_active  boolean NOT NULL DEFAULT true,
  sort       int  NOT NULL DEFAULT 0
);

CREATE TABLE closed_dates (
  date   date PRIMARY KEY,
  reason text NOT NULL DEFAULT ''
);

CREATE TYPE order_status AS ENUM (
  'menunggu_ongkir',       -- out-of-zone delivery: admin must set the fee first
  'menunggu_pembayaran',   -- transfer / QRIS, waiting for payment
  'menunggu_verifikasi',   -- proof uploaded, admin must check it
  'menunggu_konfirmasi',   -- COD, admin must confirm by WhatsApp
  'dibayar',
  'dikonfirmasi',          -- COD confirmed
  'diproses',
  'siap',                  -- ready for pickup / out for delivery
  'selesai',
  'dibatalkan'
);
CREATE TYPE fulfillment_kind AS ENUM ('pickup', 'delivery');
CREATE TYPE payment_kind AS ENUM ('transfer', 'qris', 'cod');

CREATE TABLE orders (
  id             serial PRIMARY KEY,
  code           text NOT NULL UNIQUE,                 -- SB-YYMMDD-XXXX
  status         order_status NOT NULL,
  customer_name  text NOT NULL,
  whatsapp       text NOT NULL,                        -- normalised 62xxxxxxxxx
  fulfillment    fulfillment_kind NOT NULL,
  address        text NOT NULL DEFAULT '',
  zone_id        int REFERENCES delivery_zones(id),
  out_of_zone    boolean NOT NULL DEFAULT false,
  delivery_date  date NOT NULL,
  slot_id        int NOT NULL REFERENCES time_slots(id),
  payment_method payment_kind NOT NULL,
  subtotal       int NOT NULL CHECK (subtotal >= 0),
  delivery_fee   int NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  total          int NOT NULL CHECK (total >= 0),
  note           text NOT NULL DEFAULT '',
  card_message   text NOT NULL DEFAULT '',
  created_at     timestamptz NOT NULL DEFAULT now(),
  paid_at        timestamptz,
  expires_at     timestamptz,                          -- unpaid transfer/QRIS orders auto-cancel after this
  cancel_reason  text NOT NULL DEFAULT ''
);
CREATE INDEX orders_date_idx ON orders(delivery_date, slot_id);
CREATE INDEX orders_status_idx ON orders(status, created_at DESC);

CREATE TABLE order_items (
  id               serial PRIMARY KEY,
  order_id         int  NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id       int  NOT NULL REFERENCES product_variants(id),
  product_name     text NOT NULL,                      -- snapshot
  variant_label    text NOT NULL,                      -- snapshot
  unit_price       int  NOT NULL CHECK (unit_price >= 0),
  qty              int  NOT NULL CHECK (qty > 0),
  line_total       int  NOT NULL CHECK (line_total >= 0)
);
CREATE INDEX order_items_order_idx ON order_items(order_id);

CREATE TABLE payment_proofs (
  id          serial PRIMARY KEY,
  order_id    int  NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  file_path   text NOT NULL,
  mime_type   text NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_events (
  id          serial PRIMARY KEY,
  order_id    int  NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status order_status,
  to_status   order_status NOT NULL,
  actor       text NOT NULL,                           -- 'customer' | 'system' | 'admin:<email>'
  note        text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_events_order_idx ON order_events(order_id, created_at);

CREATE TABLE settings (
  key   text PRIMARY KEY,
  value jsonb NOT NULL
);

CREATE TABLE admins (
  id            serial PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  name          text NOT NULL DEFAULT 'Admin',
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,                         -- sha256 of the cookie token
  admin_id   int  NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_attempts (
  id         serial PRIMARY KEY,
  ip         text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_ip_idx ON login_attempts(ip, created_at);

CREATE TABLE audit_log (
  id         serial PRIMARY KEY,
  actor      text NOT NULL,
  action     text NOT NULL,
  detail     jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
