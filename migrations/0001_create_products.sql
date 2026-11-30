CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (length(trim(name)) BETWEEN 1 AND 120),
  description TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO categories (id, name, description) VALUES
  (1, 'Electronics & Technology', 'Smartphones, tablets, laptops, headphones'),
  (2, 'Home Appliances', 'Vacuum cleaners, kettles, air fryers'),
  (3, 'Kitchen & Dining', 'Cookware, utensils, plates, glassware'),
  (4, 'Home & Living', 'Furniture, storage, decorations'),
  (5, 'Clothing & Fashion', 'Shirts, trousers, dresses, jackets'),
  (6, 'Shoes & Footwear', 'Trainers, boots, sandals'),
  (7, 'Bags & Luggage', 'Backpacks, handbags, suitcases'),
  (8, 'Beauty & Personal Care', 'Skincare, cosmetics, shampoo'),
  (9, 'Health & Wellness', 'Vitamins, first-aid kits, thermometers'),
  (10, 'Baby & Nursery', 'Baby bottles, nappies, pushchairs'),
  (11, 'Toys & Games', 'Dolls, puzzles, board games'),
  (12, 'Sports & Fitness', 'Rackets, exercise mats, gym equipment'),
  (13, 'Outdoor & Camping', 'Tents, sleeping bags, camping stoves'),
  (14, 'DIY & Tools', 'Drills, screwdrivers, measuring tools'),
  (15, 'Garden & Outdoor Living', 'Garden tools, planters, outdoor furniture'),
  (16, 'Automotive Accessories', 'Dashcams, car chargers, cleaning products'),
  (17, 'Office & Stationery', 'Pens, notebooks, printers, paper'),
  (18, 'Pet Supplies', 'Pet beds, bowls, toys'),
  (19, 'Food & Beverages', 'Snacks, coffee, tea, packaged food'),
  (20, 'Cleaning & Household Supplies', 'Detergents, brushes, bin bags');

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  description TEXT NOT NULL DEFAULT '',
  category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'USD'
    CHECK (length(currency) = 3 AND currency = upper(currency)),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS products_status_name_idx
  ON products (status, name COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS products_category_status_idx
  ON products (category_id, status);
