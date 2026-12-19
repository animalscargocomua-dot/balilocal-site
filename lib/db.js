'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'balilocal.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS villas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  deal_type TEXT NOT NULL CHECK (deal_type IN ('sale','rent')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','published','reserved','closed','unpublished','archived')),
  property_type TEXT NOT NULL DEFAULT 'villa',
  title_ru TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '',
  summary_ru TEXT NOT NULL DEFAULT '', summary_en TEXT NOT NULL DEFAULT '',
  description_ru TEXT NOT NULL DEFAULT '', description_en TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'Индонезия',
  island TEXT NOT NULL DEFAULT 'Бали',
  area TEXT NOT NULL DEFAULT '',
  location_public TEXT NOT NULL DEFAULT '',
  location_public_en TEXT NOT NULL DEFAULT '',
  address_private TEXT NOT NULL DEFAULT '',
  show_area INTEGER NOT NULL DEFAULT 1,
  price REAL, currency TEXT NOT NULL DEFAULT 'USD',
  price_on_request INTEGER NOT NULL DEFAULT 0,
  rent_period TEXT,
  bedrooms INTEGER, bathrooms INTEGER,
  land_area REAL, building_area REAL,
  amenities TEXT NOT NULL DEFAULT '[]',
  min_term INTEGER, min_term_unit TEXT,
  rent_terms_ru TEXT NOT NULL DEFAULT '', rent_terms_en TEXT NOT NULL DEFAULT '',
  ownership TEXT, lease_years INTEGER,
  sale_terms_ru TEXT NOT NULL DEFAULT '', sale_terms_en TEXT NOT NULL DEFAULT '',
  contact_whatsapp TEXT NOT NULL DEFAULT '',
  contact_telegram TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  seo_title_ru TEXT NOT NULL DEFAULT '', seo_title_en TEXT NOT NULL DEFAULT '',
  seo_desc_ru TEXT NOT NULL DEFAULT '', seo_desc_en TEXT NOT NULL DEFAULT '',
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS villas_public ON villas (deal_type, status, deleted_at);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  villa_id INTEGER NOT NULL REFERENCES villas(id) ON DELETE CASCADE,
  file TEXT NOT NULL,
  width INTEGER, height INTEGER,
  alt_ru TEXT NOT NULL DEFAULT '', alt_en TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  is_cover INTEGER NOT NULL DEFAULT 0,
  original_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS photos_villa ON photos (villa_id, position);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  title_ru TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '',
  excerpt_ru TEXT NOT NULL DEFAULT '', excerpt_en TEXT NOT NULL DEFAULT '',
  body_ru TEXT NOT NULL DEFAULT '', body_en TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  sources TEXT NOT NULL DEFAULT '',
  seo_title_ru TEXT NOT NULL DEFAULT '', seo_title_en TEXT NOT NULL DEFAULT '',
  seo_desc_ru TEXT NOT NULL DEFAULT '', seo_desc_en TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT
);

CREATE TABLE IF NOT EXISTS faq (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  q_ru TEXT NOT NULL DEFAULT '', a_ru TEXT NOT NULL DEFAULT '',
  q_en TEXT NOT NULL DEFAULT '', a_en TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  csrf TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
`);

// Миграции для уже созданных баз
const villaCols = db.prepare('PRAGMA table_info(villas)').all().map((c) => c.name);
if (!villaCols.includes('is_example')) db.exec('ALTER TABLE villas ADD COLUMN is_example INTEGER NOT NULL DEFAULT 0');

// Значения по умолчанию: только то, что подтвердил владелец.
const DEFAULT_SETTINGS = {
  whatsapp: '+6281330802043',
  telegram: '@alfianafaa',
  email: '',
  about_ru: '',
  about_en: '',
  hero_image: '',
  founder_image: '',
  founder_name_ru: 'Alfiana Anggraini',
  founder_name_en: 'Alfiana Anggraini',
  site_url: process.env.SITE_URL || 'http://localhost:3000',
};
const insSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) insSetting.run(k, v);

function getSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const s = {};
  for (const r of rows) s[r.key] = r.value;
  if (process.env.SITE_URL) s.site_url = process.env.SITE_URL;
  return s;
}
function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
}

module.exports = { db, DATA_DIR, getSettings, setSetting };
