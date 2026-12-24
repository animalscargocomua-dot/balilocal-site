'use strict';
// База: SQLite внутри Cloudflare Durable Object. Интерфейс как у better-sqlite3 (prepare/get/all/run),
// чтобы остальной код сайта не менялся.
let SQL = null, STORAGE = null;

function bindArgs(sql, args) {
  const isObj = args.length === 1 && args[0] && typeof args[0] === 'object' && !Array.isArray(args[0]) && !(args[0] instanceof ArrayBuffer) && !ArrayBuffer.isView(args[0]);
  if (isObj && !/@[A-Za-z_]/.test(sql)) return [sql, []];
  if (isObj) {
    const o = args[0]; const vals = [];
    const q = sql.replace(/@([A-Za-z_]\w*)/g, (_, k) => { const v = o[k]; vals.push(v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v); return '?'; });
    return [q, vals];
  }
  return [sql, args.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v))];
}
const db = {
  prepare(sql) {
    return {
      all: (...a) => { const [q, v] = bindArgs(sql, a); return SQL.exec(q, ...v).toArray(); },
      get: (...a) => { const [q, v] = bindArgs(sql, a); const r = SQL.exec(q, ...v).toArray(); return r[0]; },
      run: (...a) => {
        const [q, v] = bindArgs(sql, a); const c = SQL.exec(q, ...v);
        const changes = c.rowsWritten;
        const id = SQL.exec('SELECT last_insert_rowid() AS id').one().id;
        return { changes, lastInsertRowid: id };
      },
    };
  },
  exec(sql) { SQL.exec(sql); },
  pragma() {},
  transaction(fn) { return (...a) => STORAGE.transactionSync(() => fn(...a)); },
};
const DATA_DIR = '';

function init(storage) {
  STORAGE = storage; SQL = storage.sql;
  SQL.exec(`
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
  SQL.exec(`CREATE TABLE IF NOT EXISTS admin_secrets (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  SQL.exec(`CREATE TABLE IF NOT EXISTS villa_redirects (old_slug TEXT PRIMARY KEY, villa_id INTEGER NOT NULL)`);
  SQL.exec(`CREATE TABLE IF NOT EXISTS media (key TEXT PRIMARY KEY, data BLOB NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  migrate();
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) ins.run(k, v);
}
function migrate() {
  // Миграции для уже созданных баз
  function addCols(table, cols, def = "TEXT NOT NULL DEFAULT ''") {
    const have = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    for (const c of cols) if (!have.includes(c)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${c} ${def}`);
  }
  addCols('villas', ['is_example'], 'INTEGER NOT NULL DEFAULT 0');
  const EXTRA_LANGS = ['uk', 'id'];
  const per = (bases) => EXTRA_LANGS.flatMap((l) => bases.map((b) => `${b}_${l}`));
  addCols('villas', per(['title', 'summary', 'description', 'location_public', 'rent_terms', 'sale_terms', 'seo_title', 'seo_desc']));
  addCols('articles', per(['title', 'excerpt', 'body', 'seo_title', 'seo_desc']));
  addCols('faq', per(['q', 'a']));
  
  
}
// Значения по умолчанию: только то, что подтвердил владелец.
const DEFAULT_SETTINGS = {
  whatsapp: '+6281330802043',
  telegram: '@alfianafaa',
  email: 'Fauziahfia00@gmail.com',
  office_address: "Gg. Tunjung Biru IV A2, Jl. Sedap Malam, Sumerta Kelod, Kec. Denpasar Timur, Kota Denpasar, Bali 80237, Indonesia",
  about_ru: "Alfiana Fauziah Anggraini - предприниматель и специалист по недвижимости на Бали, Индонезия.\n\nЖивёт и работает на Бали, хорошо знакома с местным рынком, особенностями жизни и ведения бизнеса на острове.\n\nПомогает клиентам находить подходящие объекты недвижимости, подбирать варианты для проживания, инвестиций и долгосрочных проектов.\n\nГлавные принципы работы - индивидуальный подход, прозрачность сотрудничества, надёжность и сопровождение клиента на каждом этапе.",
  about_en: "Alfiana Fauziah Anggraini is an entrepreneur and real estate specialist in Bali, Indonesia.\n\nShe lives and works in Bali and knows the local market well, along with the realities of living and doing business on the island.\n\nShe helps clients find the right property and choose options for living, investment and long-term projects.\n\nHer key principles are an individual approach, transparent cooperation, reliability and support for the client at every stage.",
  hero_image: '',
  founder_image: '',
  founder_name_ru: 'Alfiana Fauziah Anggraini',
  founder_name_en: 'Alfiana Fauziah Anggraini',
  about_uk: "Alfiana Fauziah Anggraini - підприємиця та фахівчиня з нерухомості на Балі, Індонезія.\n\nЖиве та працює на Балі, добре знає місцевий ринок, особливості життя та ведення бізнесу на острові.\n\nДопомагає клієнтам знаходити відповідні об’єкти нерухомості, підбирати варіанти для проживання, інвестицій і довгострокових проєктів.\n\nГоловні принципи роботи - індивідуальний підхід, прозорість співпраці, надійність і супровід клієнта на кожному етапі.",
  about_id: "Alfiana Fauziah Anggraini adalah pengusaha dan spesialis properti di Bali, Indonesia.\n\nIa tinggal dan bekerja di Bali, serta memahami pasar lokal, kehidupan dan cara berbisnis di pulau ini.\n\nIa membantu klien menemukan properti yang tepat dan memilih pilihan untuk tempat tinggal, investasi maupun proyek jangka panjang.\n\nPrinsip utamanya adalah pendekatan personal, kerja sama yang transparan, keandalan dan pendampingan klien di setiap tahap.",
  site_url: (typeof process !== 'undefined' && process.env.SITE_URL) || 'https://baliluxrealty.com',
};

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

module.exports = { db, DATA_DIR, getSettings, setSetting, init };
