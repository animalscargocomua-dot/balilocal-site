'use strict';
const { db } = require('./db');
const { slugify } = require('./util');
const { AMENITIES, TYPES, CURRENCIES, PERIODS, TERM_UNITS, LANGS } = require('./i18n');

const PUBLIC_STATUSES = ['published', 'reserved', 'closed'];
const ALL_STATUSES = ['draft', 'published', 'reserved', 'closed', 'unpublished', 'archived'];

const TEXT_FIELDS = [
  'title_ru', 'title_en', 'summary_ru', 'summary_en', 'description_ru', 'description_en',
  'country', 'island', 'area', 'location_public', 'location_public_en', 'address_private',
  'rent_terms_ru', 'rent_terms_en', 'sale_terms_ru', 'sale_terms_en',
  'contact_whatsapp', 'contact_telegram', 'contact_email',
  'seo_title_ru', 'seo_title_en', 'seo_desc_ru', 'seo_desc_en', 'admin_notes',
  ...['uk', 'id'].flatMap((l) => ['title', 'summary', 'description', 'location_public', 'rent_terms', 'sale_terms', 'seo_title', 'seo_desc'].map((b) => `${b}_${l}`)),
];
const LIMITS = {};
for (const l of ['ru', 'en', 'uk', 'id']) Object.assign(LIMITS, { [`title_${l}`]: 120, [`summary_${l}`]: 300, [`seo_title_${l}`]: 70, [`seo_desc_${l}`]: 170 });

function num(v, { int = false, min = 0, max = 1e12 } = {}) {
  if (v === undefined || v === null || String(v).trim() === '') return { value: null };
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) return { error: true };
  return { value: int ? Math.round(n) : n };
}

// Разбирает и проверяет данные формы. Возвращает { data, errors }.
function parseForm(body, { id } = {}) {
  const errors = {};
  const d = {};
  for (const f of TEXT_FIELDS) {
    d[f] = String(body[f] ?? '').trim();
    if (LIMITS[f] && d[f].length > LIMITS[f]) errors[f] = `Не длиннее ${LIMITS[f]} символов`;
    if (d[f].length > 20000) errors[f] = 'Слишком длинный текст';
  }
  d.deal_type = body.deal_type === 'rent' ? 'rent' : body.deal_type === 'sale' ? 'sale' : '';
  if (!d.deal_type) errors.deal_type = 'Выберите: продажа или аренда';
  d.property_type = TYPES.includes(body.property_type) ? body.property_type : 'villa';
  d.status = ALL_STATUSES.includes(body.status) ? body.status : 'draft';

  if (!d.title_ru) errors.title_ru = 'Укажите название на русском';
  if (!d.area) errors.area = 'Укажите район - его видно в карточке и фильтрах';

  d.price_on_request = body.price_on_request ? 1 : 0;
  const price = num(body.price, { max: 1e13 });
  if (price.error) errors.price = 'Введите число без букв, например 450000';
  d.price = price.value;
  if (!d.price_on_request && d.price === null) errors.price = 'Укажите цену или отметьте «Цена по запросу»';
  d.currency = CURRENCIES.includes(body.currency) ? body.currency : 'USD';

  for (const [f, opt, msg] of [
    ['bedrooms', { int: true, max: 100 }, 'Целое число от 0 до 100'],
    ['bathrooms', { int: true, max: 100 }, 'Целое число от 0 до 100'],
    ['land_area', { max: 1e7 }, 'Площадь в м², например 300'],
    ['building_area', { max: 1e6 }, 'Площадь в м², например 180'],
  ]) {
    const r = num(body[f], opt);
    if (r.error) errors[f] = msg;
    d[f] = r.value;
  }

  const am = [].concat(body.amenities || []).filter((a) => AMENITIES.includes(a));
  d.amenities = JSON.stringify([...new Set(am)]);
  d.show_area = body.show_area === '0' ? 0 : 1;
  d.is_example = body.is_example ? 1 : 0;

  if (d.deal_type === 'rent') {
    d.rent_period = PERIODS.includes(body.rent_period) ? body.rent_period : null;
    if (!d.rent_period && !d.price_on_request) errors.rent_period = 'Выберите период оплаты';
    const t = num(body.min_term, { int: true, max: 1000 });
    if (t.error) errors.min_term = 'Целое число';
    d.min_term = t.value;
    d.min_term_unit = TERM_UNITS.includes(body.min_term_unit) ? body.min_term_unit : 'month';
    d.ownership = null; d.lease_years = null;
  } else {
    d.rent_period = null; d.min_term = null; d.min_term_unit = null;
    d.ownership = ['leasehold', 'freehold'].includes(body.ownership) ? body.ownership : null;
    const ly = num(body.lease_years, { int: true, max: 200 });
    if (ly.error) errors.lease_years = 'Целое число лет';
    d.lease_years = d.ownership === 'leasehold' ? ly.value : null;
  }

  if (d.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contact_email)) errors.contact_email = 'Проверьте формат email';
  if (d.contact_whatsapp && String(d.contact_whatsapp).replace(/\D/g, '').length < 8) errors.contact_whatsapp = 'Номер в международном формате, например +62...';

  let slug = slugify(Array.isArray(body.slug) ? body.slug[0] : body.slug || '');
  if (slug) {
    // Адрес задан вручную: занятый не подменяем молча, а сообщаем
    if (db.prepare('SELECT id FROM villas WHERE slug = ? AND id != ?').get(slug, id || 0)) errors.slug = 'Этот адрес уже занят другим объявлением';
    d.slug = slug;
  } else {
    slug = slugify(d.title_en || d.title_ru) || 'villa';
    d.slug = uniqueSlug(slug, id);
  }
  if (body.slug && slugify(body.slug) !== String(body.slug).trim()) {
    // Разрешаем, но сообщаем, что URL был нормализован (не ошибка).
    d._slug_normalized = true;
  }
  return { data: d, errors };
}

function uniqueSlug(base, id) {
  let s = base, i = 2;
  while (db.prepare('SELECT id FROM villas WHERE slug = ? AND id != ?').get(s, id || 0)) s = `${base}-${i++}`;
  return s;
}

// Проверка перед публикацией - что нужно, чтобы страница не была пустой.
function publishProblems(villa, photoCount) {
  const p = [];
  if (!villa.description_ru) p.push('Добавьте полное описание на русском');
  if (photoCount < 1) p.push('Загрузите хотя бы одно фото');
  return p;
}

const COLS = ['slug', 'deal_type', 'status', 'property_type', ...TEXT_FIELDS, 'show_area', 'price', 'currency', 'price_on_request',
  'rent_period', 'bedrooms', 'bathrooms', 'land_area', 'building_area', 'amenities', 'min_term', 'min_term_unit', 'ownership', 'lease_years', 'is_example'];

function insert(d) {
  const cols = COLS.join(', ');
  const ph = COLS.map((c) => '@' + c).join(', ');
  const info = db.prepare(`INSERT INTO villas (${cols}, published_at) VALUES (${ph}, CASE WHEN @status IN ('published','reserved','closed') THEN datetime('now') END)`).run(d);
  return info.lastInsertRowid;
}
function update(id, d) {
  const set = COLS.map((c) => `${c} = @${c}`).join(', ');
  db.prepare(`UPDATE villas SET ${set}, updated_at = datetime('now'),
    published_at = CASE WHEN @status IN ('published','reserved','closed') AND published_at IS NULL THEN datetime('now') ELSE published_at END
    WHERE id = @id`).run({ ...d, id });
}
function setStatus(id, status) {
  db.prepare(`UPDATE villas SET status = ?, updated_at = datetime('now'),
    published_at = CASE WHEN ? IN ('published','reserved','closed') AND published_at IS NULL THEN datetime('now') ELSE published_at END
    WHERE id = ?`).run(status, status, id);
}

function get(id) { return db.prepare('SELECT * FROM villas WHERE id = ?').get(id); }
function photos(villaId) {
  return db.prepare('SELECT * FROM photos WHERE villa_id = ? ORDER BY is_cover DESC, position ASC, id ASC').all(villaId);
}
function cover(villaId) {
  return db.prepare('SELECT * FROM photos WHERE villa_id = ? ORDER BY is_cover DESC, position ASC, id ASC LIMIT 1').get(villaId);
}

function langOk(lang) { return `v.title_${LANGS.includes(lang) ? lang : 'ru'} != ''`; }

// Публичный поиск с фильтрами
function search(lang, deal, q) {
  const where = [`v.deal_type = @deal`, `v.status IN ('published','reserved','closed')`, `v.deleted_at IS NULL`, langOk(lang)];
  const p = { deal };
  if (q.area) { where.push('v.area = @area AND v.show_area = 1'); p.area = q.area; }
  if (q.type && TYPES.includes(q.type)) { where.push('v.property_type = @type'); p.type = q.type; }
  const pmin = Number(q.pmin), pmax = Number(q.pmax);
  if (q.pmin && Number.isFinite(pmin)) { where.push('v.price >= @pmin AND v.price_on_request = 0'); p.pmin = pmin; }
  if (q.pmax && Number.isFinite(pmax)) { where.push('v.price <= @pmax AND v.price_on_request = 0'); p.pmax = pmax; }
  const beds = parseInt(q.beds, 10);
  if (beds > 0) { where.push('v.bedrooms >= @beds'); p.beds = beds; }
  const land = Number(q.land); if (q.land && land > 0) { where.push('v.land_area >= @land'); p.land = land; }
  const bld = Number(q.bld); if (q.bld && bld > 0) { where.push('v.building_area >= @bld'); p.bld = bld; }
  if (q.pool === '1') where.push(`EXISTS (SELECT 1 FROM json_each(v.amenities) WHERE value = 'pool')`);
  if (q.avail === '1') where.push(`v.status = 'published'`);
  if (deal === 'sale' && ['leasehold', 'freehold'].includes(q.own)) { where.push('v.ownership = @own'); p.own = q.own; }
  if (deal === 'rent') {
    if (PERIODS.includes(q.period)) { where.push('v.rent_period = @period'); p.period = q.period; }
    const term = parseInt(q.term, 10);
    if (term > 0) {
      // срок в месяцах: показываем виллы, где минимальный срок не больше выбранного
      where.push(`(v.min_term IS NULL OR (CASE v.min_term_unit WHEN 'day' THEN v.min_term / 30.0 WHEN 'year' THEN v.min_term * 12 ELSE v.min_term END) <= @term)`);
      p.term = term;
    }
  }
  const orders = {
    new: 'v.published_at DESC, v.id DESC',
    price_asc: 'v.price_on_request ASC, v.price ASC',
    price_desc: 'v.price_on_request ASC, v.price DESC',
    area: 'v.building_area IS NULL, v.building_area DESC',
  };
  const order = orders[q.sort] || orders.new;
  // Доступные объекты всегда выше проданных/сданных
  const sql = `FROM villas v WHERE ${where.join(' AND ')}`;
  const total = db.prepare(`SELECT COUNT(*) c ${sql}`).get(p).c;
  const perPage = 12;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, parseInt(q.page, 10) || 1), pages);
  const rows = db.prepare(`SELECT v.* ${sql} ORDER BY (v.status = 'closed') ASC, v.is_example ASC, ${order} LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`).all(p);
  for (const r of rows) r.cover = cover(r.id);
  return { rows, total, page, pages };
}

function areas(lang, deal) {
  return db.prepare(`SELECT DISTINCT v.area FROM villas v WHERE v.deal_type = ? AND v.status IN ('published','reserved','closed')
    AND v.deleted_at IS NULL AND v.show_area = 1 AND v.area != '' AND ${langOk(lang)} ORDER BY v.area`).all(deal).map((r) => r.area);
}
function countPublic(lang, deal) {
  return db.prepare(`SELECT COUNT(*) c FROM villas v WHERE v.deal_type = ? AND v.status IN ('published','reserved','closed') AND v.deleted_at IS NULL AND ${langOk(lang)}`).get(deal).c;
}
function latest(lang, deal, n = 3) {
  const rows = db.prepare(`SELECT v.* FROM villas v WHERE v.deal_type = ? AND v.status IN ('published','reserved') AND v.deleted_at IS NULL AND ${langOk(lang)}
    ORDER BY v.is_example ASC, v.published_at DESC LIMIT ?`).all(deal, n);
  for (const r of rows) r.cover = cover(r.id);
  return rows;
}
function bySlug(slug) {
  return db.prepare(`SELECT * FROM villas WHERE slug = ? AND deleted_at IS NULL`).get(slug);
}
// Старые адреса опубликованных объектов: для 301-перенаправления
function rememberSlug(oldSlug, villaId) {
  db.prepare('INSERT OR REPLACE INTO villa_redirects (old_slug, villa_id) VALUES (?, ?)').run(oldSlug, villaId);
}
function forgetSlug(slug) { db.prepare('DELETE FROM villa_redirects WHERE old_slug = ?').run(slug); }
function redirectTarget(slug) {
  const r = db.prepare('SELECT villa_id FROM villa_redirects WHERE old_slug = ?').get(slug);
  return r ? db.prepare('SELECT * FROM villas WHERE id = ? AND deleted_at IS NULL').get(r.villa_id) : null;
}
function similar(v, lang, n = 3) {
  const rows = db.prepare(`SELECT v.* FROM villas v WHERE v.deal_type = ? AND v.id != ? AND v.status IN ('published','reserved') AND v.deleted_at IS NULL AND ${langOk(lang)}
    ORDER BY (v.area = ?) DESC, ABS(COALESCE(v.bedrooms,0) - ?) ASC, v.published_at DESC LIMIT ?`).all(v.deal_type, v.id, v.area, v.bedrooms || 0, n);
  for (const r of rows) r.cover = cover(r.id);
  return rows;
}
function isPublic(v) { return v && !v.deleted_at && PUBLIC_STATUSES.includes(v.status); }

module.exports = {
  parseForm, insert, update, setStatus, get, photos, cover, search, areas, latest, bySlug, similar,
  isPublic, publishProblems, countPublic, PUBLIC_STATUSES, ALL_STATUSES, uniqueSlug, TEXT_FIELDS, rememberSlug, forgetSlug, redirectTarget,
};
