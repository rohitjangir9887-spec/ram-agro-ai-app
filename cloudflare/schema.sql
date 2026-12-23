-- Cloudflare D1 (₹0 Free SQLite Database) schema for Ram Agro AI
CREATE TABLE IF NOT EXISTS plots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plot_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  crop TEXT NOT NULL,
  area_sqm REAL NOT NULL,
  area_bigha REAL NOT NULL,
  area_acre REAL NOT NULL,
  area_hectare REAL NOT NULL,
  points_json TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  crop TEXT NOT NULL,
  category TEXT NOT NULL,
  disease_name TEXT NOT NULL,
  severity TEXT DEFAULT 'moderate',
  source TEXT DEFAULT 'offline_faq',
  location TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS weather_cache (
  cache_key TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS mandi_cache (
  id TEXT PRIMARY KEY,
  commodity TEXT NOT NULL,
  market TEXT NOT NULL,
  state TEXT NOT NULL,
  modal_price REAL NOT NULL,
  arrival_date TEXT,
  updated_at INTEGER NOT NULL
);
