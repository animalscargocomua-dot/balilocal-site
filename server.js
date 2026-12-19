'use strict';
const path = require('path');
const express = require('express');
const multer = require('multer');

const { db, getSettings, setSetting } = require('./lib/db');
const auth = require('./lib/auth');
const V = require('./lib/villas');
const images = require('./lib/images');
const { slugify, plain, esc } = require('./lib/util');
const { LANGS, PATHS, T } = require('./lib/i18n');
const pub = require('./views/public');
const adm = require('./views/admin');

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', 1);

// ---------- Заголовки безопасности ----------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  if (process.env.NODE_ENV === 'production') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
});

app.use(express.urlencoded({ extended: false, limit: '1mb', parameterLimit: 300 }));
app.use(express.json({ limit: '100kb' }));

// ---------- Статика ----------
const long = { maxAge: '30d', immutable: true };
app.use('/static/fonts', express.static(path.join(__dirname, 'node_modules/@fontsource/manrope/files'), long));
app.use('/static/fonts', express.static(path.join(__dirname, 'node_modules/@fontsource/golos-text/files'), long));
app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0 }));
app.use('/media', express.static(images.UPLOAD_DIR, long));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: images.MAX_BYTES, files: 20, fields: 60 },
});

// ---------- Общие данные публичных страниц ----------
function navFlags(lang) {
  const tcol = lang === 'en' ? 'title_en' : 'title_ru';
  return {
    articles: db.prepare(`SELECT COUNT(*) c FROM articles WHERE status = 'published' AND ${tcol} != ''`).get().c > 0,
    faq: db.prepare(`SELECT COUNT(*) c FROM faq WHERE published = 1 AND ${lang === 'en' ? "(q_en != '' OR q_ru != '')" : "q_ru != ''"}`).get().c > 0,
  };
}
function render(res, lang, ctx, body, status = 200) {
  const settings = ctx.settings || getSettings();
  res.status(status).type('html').send(pub.layout({ ...ctx, lang, settings, nav: navFlags(lang) }, body));
}
function siteUrl(settings) { return (settings.site_url || '').replace(/\/$/, ''); }
function notFound(res, lang = 'ru') {
  const t = T[lang];
  render(res, lang, { title: `${t.nf_title} · BaliLocal`, description: t.nf_text, noindex: true, alternates: {} }, pub.notFound({ lang }), 404);
}
const orgLd = (settings) => ({
  '@context': 'https://schema.org', '@type': 'Organization', name: 'BaliLocal', url: siteUrl(settings) + '/',
  ...(settings.whatsapp ? { telephone: settings.whatsapp } : {}),
  ...(settings.email ? { email: settings.email } : {}),
});

app.get('/', (req, res) => {
  const al = String(req.get('accept-language') || '').toLowerCase();
  const prefersEn = al && !al.startsWith('ru') && /^(en|id|de|fr|es|it|nl|zh|ja|ko)/.test(al);
  res.redirect(302, prefersEn ? '/en/' : '/ru/');
});

for (const lang of LANGS) {
  const P = PATHS[lang];
  const t = T[lang];
  const alt = (key) => ({ ru: PATHS.ru[key], en: PATHS.en[key] });
  const homeCrumb = { name: lang === 'en' ? 'Home' : 'Главная', url: P.home };

  app.get(P.home, (req, res) => {
    const settings = getSettings();
    const tcol = lang === 'en' ? 'title_en' : 'title_ru';
    const articles = db.prepare(`SELECT * FROM articles WHERE status='published' AND ${tcol} != '' ORDER BY updated_at DESC LIMIT 3`).all();
    const faqs = db.prepare(`SELECT * FROM faq WHERE published = 1 ORDER BY position, id`).all().filter((f) => (lang === 'en' ? f.q_en || f.q_ru : f.q_ru));
    const body = pub.home({
      lang, settings, articles, faqs,
      latestSale: V.latest(lang, 'sale'), latestRent: V.latest(lang, 'rent'),
      counts: { sale: V.countPublic(lang, 'sale'), rent: V.countPublic(lang, 'rent') },
    });
    render(res, lang, {
      settings, title: t.home_title, description: t.home_desc, canonical: P.home, alternates: alt('home'), section: 'home', hero: true,
      ogImage: settings.hero_image ? images.src(settings.hero_image, 1600) : '',
      jsonld: [orgLd(settings), { '@context': 'https://schema.org', '@type': 'WebSite', name: 'BaliLocal', url: siteUrl(settings) + P.home, inLanguage: lang }],
    }, body);
  });

  for (const deal of ['sale', 'rent']) {
    app.get(P[deal], (req, res) => {
      const settings = getSettings();
      const allowed = ['area', 'pmin', 'pmax', 'beds', 'type', 'land', 'bld', 'pool', 'avail', 'own', 'period', 'term', 'sort', 'page'];
      const q = {};
      for (const k of allowed) if (typeof req.query[k] === 'string' && req.query[k].length < 60) q[k] = req.query[k].trim();
      const result = V.search(lang, deal, q);
      const totalAll = V.countPublic(lang, deal);
      const name = deal === 'sale' ? t.sale_title : t.rent_title;
      const cr = pub.crumbs([homeCrumb, { name: deal === 'sale' ? t.nav_sale : t.nav_rent, url: P[deal] }], siteUrl(settings));
      const filtered = Object.keys(q).some((k) => k !== 'page' && q[k]);
      const ldList = {
        '@context': 'https://schema.org', '@type': 'ItemList', name,
        itemListElement: result.rows.filter((v) => !v.is_example).map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: siteUrl(settings) + pub.villaUrl(v, lang), name: pub.tr(v, 'title', lang) })),
      };
      const page = result.page > 1 ? ` · ${t.page} ${result.page}` : '';
      render(res, lang, {
        settings, title: `${name}${page} · BaliLocal`, description: deal === 'sale' ? t.sale_lead : t.rent_lead,
        canonical: P[deal] + (result.page > 1 && !filtered ? `?page=${result.page}` : ''),
        noindex: filtered && !(Object.keys(q).length === 1 && q.page),
        alternates: alt(deal), section: deal, hero: true, jsonld: [cr.ld, ...(result.rows.length ? [ldList] : [])],
      }, pub.catalog({ lang, deal, result, areas: V.areas(lang, deal), q, settings, crumbsHtml: cr.html, totalAll }));
    });

    app.get(P[deal] + ':slug/', (req, res) => {
      const v = V.bySlug(req.params.slug);
      if (!v || !V.isPublic(v)) return notFound(res, lang);
      if (v.deal_type !== deal) return res.redirect(301, pub.villaUrl(v, lang));
      if (lang === 'en' && !v.title_en) return res.redirect(302, pub.villaUrl(v, 'ru'));
      renderVilla(res, lang, v, {});
    });
  }

  app.get(P.areas, (req, res) => {
    const settings = getSettings();
    const cr = pub.crumbs([homeCrumb, { name: t.districts_title, url: P.areas }], siteUrl(settings));
    render(res, lang, { settings, title: `${t.districts_title} · BaliLocal`, description: t.areas_page_lead, canonical: P.areas, alternates: alt('areas'), section: 'areas', jsonld: [cr.ld] },
      pub.areasPage({ lang, crumbsHtml: cr.html, settings }));
  });

  app.get(P.articles, (req, res) => {
    const settings = getSettings();
    const tcol = lang === 'en' ? 'title_en' : 'title_ru';
    const articles = db.prepare(`SELECT * FROM articles WHERE status='published' AND ${tcol} != '' ORDER BY updated_at DESC`).all();
    const cr = pub.crumbs([homeCrumb, { name: t.articles_title, url: P.articles }], siteUrl(settings));
    render(res, lang, { settings, title: `${t.articles_title} · BaliLocal`, description: t.articles_lead, canonical: P.articles, alternates: alt('articles'), section: 'articles', noindex: !articles.length, jsonld: [cr.ld] },
      pub.articlesList({ lang, articles, crumbsHtml: cr.html }));
  });
  app.get(P.articles + ':slug/', (req, res) => {
    const a = db.prepare(`SELECT * FROM articles WHERE slug = ? AND status = 'published'`).get(req.params.slug);
    if (!a || !(lang === 'en' ? a.title_en : a.title_ru)) return notFound(res, lang);
    const settings = getSettings();
    const title = pub.tr(a, 'title', lang);
    const cr = pub.crumbs([homeCrumb, { name: t.articles_title, url: P.articles }, { name: title, url: pub.articleUrl(a, lang) }], siteUrl(settings));
    const alternates = { ru: pub.articleUrl(a, 'ru') }; if (a.title_en) alternates.en = pub.articleUrl(a, 'en');
    const ld = {
      '@context': 'https://schema.org', '@type': 'Article', headline: title, inLanguage: lang,
      dateModified: a.updated_at.replace(' ', 'T') + 'Z', ...(a.published_at ? { datePublished: a.published_at.replace(' ', 'T') + 'Z' } : {}),
      ...(a.author ? { author: { '@type': 'Person', name: a.author } } : {}),
      publisher: { '@type': 'Organization', name: 'BaliLocal' }, mainEntityOfPage: siteUrl(settings) + pub.articleUrl(a, lang),
    };
    render(res, lang, {
      settings, title: (lang === 'en' ? a.seo_title_en : a.seo_title_ru) || `${title} · BaliLocal`,
      description: (lang === 'en' ? a.seo_desc_en : a.seo_desc_ru) || plain(pub.tr(a, 'excerpt', lang) || pub.tr(a, 'body', lang), 160),
      canonical: pub.articleUrl(a, lang), alternates, section: 'articles', jsonld: [cr.ld, ld],
    }, pub.article({ lang, a, crumbsHtml: cr.html }));
  });

  app.get(P.faq, (req, res) => {
    const settings = getSettings();
    const faqs = db.prepare(`SELECT * FROM faq WHERE published = 1 ORDER BY position, id`).all().filter((f) => (lang === 'en' ? f.q_en || f.q_ru : f.q_ru));
    const cr = pub.crumbs([homeCrumb, { name: t.faq_title, url: P.faq }], siteUrl(settings));
    const ld = faqs.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: lang === 'en' ? f.q_en || f.q_ru : f.q_ru, acceptedAnswer: { '@type': 'Answer', text: plain(lang === 'en' ? f.a_en || f.a_ru : f.a_ru, 2000) } })) }] : [];
    render(res, lang, { settings, title: `${t.faq_title} · BaliLocal`, description: t.faq_lead, canonical: P.faq, alternates: alt('faq'), section: 'faq', noindex: !faqs.length, jsonld: [cr.ld, ...ld] },
      pub.faqPage({ lang, faqs, crumbsHtml: cr.html }));
  });

  app.get(P.about, (req, res) => {
    const settings = getSettings();
    const cr = pub.crumbs([homeCrumb, { name: t.about_title, url: P.about }], siteUrl(settings));
    const text = lang === 'en' ? settings.about_en || settings.about_ru : settings.about_ru;
    render(res, lang, { settings, title: `${t.about_title}`, description: text ? plain(text, 160) : t.footer_note, canonical: P.about, alternates: alt('about'), section: 'about', noindex: !text, jsonld: [cr.ld] },
      pub.about({ lang, settings, crumbsHtml: cr.html }));
  });

  app.get(P.contacts, (req, res) => {
    const settings = getSettings();
    const cr = pub.crumbs([homeCrumb, { name: t.contacts_title, url: P.contacts }], siteUrl(settings));
    render(res, lang, { settings, title: `${t.contacts_title} · BaliLocal`, description: t.contacts_lead, canonical: P.contacts, alternates: alt('contacts'), section: 'contacts', jsonld: [cr.ld, orgLd(settings)] },
      pub.contacts({ lang, settings, crumbsHtml: cr.html }));
  });
}

function renderVilla(res, lang, v, { preview = false }) {
  const settings = getSettings();
  const t = T[lang];
  const P = PATHS[lang];
  const photos = V.photos(v.id);
  const url = siteUrl(settings) + pub.villaUrl(v, lang);
  const title = pub.tr(v, 'title', lang);
  const cr = pub.crumbs([
    { name: lang === 'en' ? 'Home' : 'Главная', url: P.home },
    { name: v.deal_type === 'sale' ? t.nav_sale : t.nav_rent, url: P[v.deal_type] },
    { name: title, url: pub.villaUrl(v, lang) },
  ], siteUrl(settings));
  const alternates = { ru: pub.villaUrl(v, 'ru') }; if (v.title_en) alternates.en = pub.villaUrl(v, 'en');
  const pr = pub.priceText(v, t, lang);
  const ld = {
    '@context': 'https://schema.org', '@type': 'RealEstateListing', name: title, url,
    description: plain(pub.tr(v, 'summary', lang) || pub.tr(v, 'description', lang), 300),
    datePosted: (v.published_at || v.created_at).replace(' ', 'T') + 'Z', dateModified: v.updated_at.replace(' ', 'T') + 'Z',
    ...(photos.length ? { image: photos.slice(0, 6).map((p) => siteUrl(settings) + images.src(p.file, 1600)) } : {}),
    ...(!v.price_on_request && v.price !== null ? {
      offers: {
        '@type': 'Offer', price: v.price, priceCurrency: v.currency,
        businessFunction: v.deal_type === 'sale' ? 'http://purl.org/goodrelations/v1#Sell' : 'http://purl.org/goodrelations/v1#LeaseOut',
        availability: v.status === 'published' ? 'https://schema.org/InStock' : v.status === 'reserved' ? 'https://schema.org/LimitedAvailability' : 'https://schema.org/SoldOut',
      },
    } : {}),
  };
  const seoTitle = (lang === 'en' ? v.seo_title_en : v.seo_title_ru) || `${title} · ${pr.main}${pr.per ? ' ' + pr.per : ''} · BaliLocal`;
  const seoDesc = (lang === 'en' ? v.seo_desc_en : v.seo_desc_ru) || plain(pub.tr(v, 'summary', lang) || pub.tr(v, 'description', lang), 160) || title;
  render(res, lang, {
    settings, title: seoTitle, description: seoDesc, canonical: pub.villaUrl(v, lang), alternates: preview ? {} : alternates,
    section: v.deal_type, preview, noindex: !!v.is_example, jsonld: preview ? [] : v.is_example ? [cr.ld] : [cr.ld, ld], ogImage: photos[0] ? images.src(photos[0].file, 1600) : '',
  }, pub.villa({ lang, v, photos, settings, crumbsHtml: cr.html, similar: preview ? [] : V.similar(v, lang), url }));
}

// ---------- sitemap и robots ----------
app.get('/robots.txt', (req, res) => {
  const s = getSettings();
  res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nAllow: /\n\nSitemap: ${siteUrl(s)}/sitemap.xml\n`);
});
app.get('/sitemap.xml', (req, res) => {
  const s = getSettings(); const base = siteUrl(s);
  const entries = [];
  const add = (urls, lastmod) => {
    for (const [lang, u] of Object.entries(urls)) {
      entries.push(`<url><loc>${esc(base + u)}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}${Object.entries(urls).map(([l, uu]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(base + uu)}"/>`).join('')}</url>`);
      void lang;
    }
  };
  for (const key of ['home', 'sale', 'rent', 'areas', 'contacts']) add({ ru: PATHS.ru[key], en: PATHS.en[key] });
  if (s.about_ru) add({ ru: PATHS.ru.about, ...(s.about_en ? { en: PATHS.en.about } : {}) });
  if (navFlags('ru').faq) add({ ru: PATHS.ru.faq, en: PATHS.en.faq });
  if (navFlags('ru').articles) add({ ru: PATHS.ru.articles, en: PATHS.en.articles });
  for (const v of db.prepare(`SELECT * FROM villas WHERE status IN ('published','reserved','closed') AND deleted_at IS NULL AND is_example = 0`).all()) {
    add({ ru: pub.villaUrl(v, 'ru'), ...(v.title_en ? { en: pub.villaUrl(v, 'en') } : {}) }, v.updated_at);
  }
  for (const a of db.prepare(`SELECT * FROM articles WHERE status = 'published'`).all()) {
    add({ ru: pub.articleUrl(a, 'ru'), ...(a.title_en ? { en: pub.articleUrl(a, 'en') } : {}) }, a.updated_at);
  }
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>`);
});

// =====================================================================
// АДМИНКА
// =====================================================================
const FLASH = {
  saved: 'Сохранено', created: 'Черновик создан. Теперь можно загрузить фото.', deleted: 'Объявление перемещено в корзину.',
  restored: 'Объявление восстановлено как черновик.', destroyed: 'Объявление удалено навсегда.', settings: 'Настройки сохранены',
  a_saved: 'Статья сохранена', a_deleted: 'Статья удалена', f_saved: 'Вопрос сохранён', f_deleted: 'Вопрос удалён',
};
function flashFor(req) {
  const m = FLASH[req.query.ok];
  if (!m) return '';
  if (req.query.ok === 'deleted' && /^\d+$/.test(String(req.query.id || ''))) {
    return adm.flashBox(m, 'ok', ` <form class="inline" method="post" action="/admin/villas/${req.query.id}/restore"><input type="hidden" name="_csrf" value="${esc(req.session.csrf)}"><button class="btn btn-xs" type="submit">Отменить</button></form>`);
  }
  return adm.flashBox(m);
}

app.get('/admin/login', (req, res) => {
  if (auth.loadSession(req)) return res.redirect('/admin/villas');
  res.type('html').send(adm.login({ next: req.query.next, configured: auth.credentialsConfigured() }));
});
app.post('/admin/login', (req, res) => {
  const ip = req.ip;
  const next = typeof req.body.next === 'string' && /^\/admin(\/|$)/.test(req.body.next) ? req.body.next : '/admin/villas';
  if (!auth.loginAllowed(ip)) {
    return res.status(429).type('html').send(adm.login({ error: 'Слишком много попыток. Подождите 15 минут.', next, configured: auth.credentialsConfigured() }));
  }
  if (!auth.checkCredentials(req.body.user, req.body.password)) {
    auth.loginFailed(ip);
    return res.status(401).type('html').send(adm.login({ error: 'Неверный логин или пароль', next, configured: auth.credentialsConfigured() }));
  }
  auth.loginSucceeded(ip);
  auth.createSession(res, req);
  res.redirect(next);
});
app.post('/admin/logout', auth.requireAdmin, (req, res) => { auth.destroySession(req, res); res.redirect('/admin/login'); });

app.get('/admin', (req, res) => res.redirect('/admin/villas'));

// Идентификаторы в адресах админки - только цифры
for (const name of ['id', 'pid']) {
  app.param(name, (req, res, next, val) => (/^\d{1,10}$/.test(val) ? next() : res.status(404).send('Не найдено')));
}

// Всё остальное в админке - только после входа
app.use('/admin', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });

app.get('/admin/villas', auth.requireAdmin, (req, res) => {
  const q = {
    q: typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '',
    deal: ['sale', 'rent'].includes(req.query.deal) ? req.query.deal : '',
    status: V.ALL_STATUSES.includes(req.query.status) ? req.query.status : '',
  };
  const where = ['deleted_at IS NULL']; const p = {};
  if (q.deal) { where.push('deal_type = @deal'); p.deal = q.deal; }
  if (q.status) { where.push('status = @status'); p.status = q.status; }
  if (q.q) { where.push('(title_ru LIKE @s OR title_en LIKE @s OR area LIKE @s OR slug LIKE @s)'); p.s = `%${q.q}%`; }
  const rows = db.prepare(`SELECT v.*, (SELECT COUNT(*) FROM photos WHERE villa_id = v.id) photo_count FROM villas v WHERE ${where.join(' AND ')} ORDER BY updated_at DESC`).all(p);
  for (const r of rows) r.cover = V.cover(r.id);
  const c = (deal) => db.prepare(`SELECT COUNT(*) c FROM villas WHERE deleted_at IS NULL${deal ? ' AND deal_type = ?' : ''}`).get(...(deal ? [deal] : [])).c;
  res.type('html').send(adm.villasList({ rows, q, counts: { all: c(), sale: c('sale'), rent: c('rent') }, csrf: req.session.csrf, flash: flashFor(req) }));
});

const EMPTY_VILLA = { deal_type: '', property_type: 'villa', status: 'draft', currency: 'USD', country: 'Индонезия', island: 'Бали', amenities: '[]', show_area: 1, min_term_unit: 'month' };

app.get('/admin/villas/new', auth.requireAdmin, (req, res) => {
  const deal = ['sale', 'rent'].includes(req.query.deal) ? req.query.deal : '';
  res.type('html').send(adm.villaForm({ v: { ...EMPTY_VILLA, deal_type: deal }, csrf: req.session.csrf, isNew: true, siteUrl: getSettings().site_url }));
});

app.post('/admin/villas', auth.requireAdmin, (req, res) => {
  const { data, errors } = V.parseForm(req.body);
  let problems = [];
  if (V.PUBLIC_STATUSES.includes(data.status)) { problems = V.publishProblems(data, 0); if (problems.length) data.status = 'draft'; }
  if (Object.keys(errors).length) {
    return res.status(422).type('html').send(adm.villaForm({ v: { ...data, slug: req.body.slug }, errors, csrf: req.session.csrf, isNew: true, siteUrl: getSettings().site_url }));
  }
  const id = V.insert(data);
  res.redirect(`/admin/villas/${id}?ok=created#photos`);
});

function loadVilla(req, res) {
  const v = V.get(Number(req.params.id));
  if (!v || v.deleted_at) { res.status(404).send('Объявление не найдено'); return null; }
  return v;
}

app.get('/admin/villas/:id', auth.requireAdmin, (req, res) => {
  const v = loadVilla(req, res); if (!v) return;
  res.type('html').send(adm.villaForm({ v, photos: V.photos(v.id), csrf: req.session.csrf, flash: flashFor(req), siteUrl: getSettings().site_url }));
});

app.post('/admin/villas/:id', auth.requireAdmin, (req, res) => {
  const v = loadVilla(req, res); if (!v) return;
  const { data, errors } = V.parseForm(req.body, { id: v.id });
  const photos = V.photos(v.id);
  let problems = [];
  if (V.PUBLIC_STATUSES.includes(data.status)) { problems = V.publishProblems(data, photos.length); if (problems.length) data.status = v.status === 'draft' || !V.PUBLIC_STATUSES.includes(v.status) ? 'draft' : v.status; }
  if (Object.keys(errors).length) {
    return res.status(422).type('html').send(adm.villaForm({ v: { ...v, ...data, slug: req.body.slug }, photos, errors, csrf: req.session.csrf, siteUrl: getSettings().site_url }));
  }
  V.update(v.id, data);
  if (problems.length) {
    return res.status(200).type('html').send(adm.villaForm({ v: V.get(v.id), photos, problems, csrf: req.session.csrf, siteUrl: getSettings().site_url }));
  }
  res.redirect(`/admin/villas/${v.id}?ok=saved`);
});

app.get('/admin/villas/:id/preview', auth.requireAdmin, (req, res) => {
  const v = loadVilla(req, res); if (!v) return;
  const lang = req.query.lang === 'en' && v.title_en ? 'en' : 'ru';
  res.setHeader('X-Robots-Tag', 'noindex');
  renderVilla(res, lang, v, { preview: true });
});

app.post('/admin/villas/:id/delete', auth.requireAdmin, (req, res) => {
  db.prepare(`UPDATE villas SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL`).run(Number(req.params.id));
  res.redirect(`/admin/villas?ok=deleted&id=${Number(req.params.id)}`);
});
app.post('/admin/villas/:id/restore', auth.requireAdmin, (req, res) => {
  // Восстанавливаем как черновик, чтобы объект не появился на сайте неожиданно
  db.prepare(`UPDATE villas SET deleted_at = NULL, status = 'draft', updated_at = datetime('now') WHERE id = ?`).run(Number(req.params.id));
  res.redirect(`/admin/villas/${Number(req.params.id)}?ok=restored`);
});
app.post('/admin/villas/:id/destroy', auth.requireAdmin, (req, res) => {
  const v = V.get(Number(req.params.id));
  if (v && v.deleted_at) {
    for (const p of V.photos(v.id)) images.removeFiles(p.file);
    db.prepare('DELETE FROM villas WHERE id = ?').run(v.id);
  }
  res.redirect('/admin/trash?ok=destroyed');
});
app.get('/admin/trash', auth.requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM villas WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC').all();
  for (const r of rows) r.cover = V.cover(r.id);
  res.type('html').send(adm.trash({ rows, csrf: req.session.csrf, flash: flashFor(req) }));
});

// ---------- Фото (JSON API) ----------
function photoJson(villaId) {
  return V.photos(villaId).map((p) => ({ id: p.id, src: images.src(p.file, 480), is_cover: !!p.is_cover, alt_ru: p.alt_ru, alt_en: p.alt_en }));
}
function touch(villaId) { db.prepare(`UPDATE villas SET updated_at = datetime('now') WHERE id = ?`).run(villaId); }

app.post('/admin/villas/:id/photos', auth.requireSession, (req, res, next) => {
  upload.array('photos', 20)(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Файл больше 15 МБ' : err.code === 'LIMIT_FILE_COUNT' ? 'Не больше 20 фото за раз' : 'Ошибка загрузки';
      return res.status(400).json({ error: msg });
    }
    next();
  });
}, auth.checkCsrf, async (req, res) => {
  const v = V.get(Number(req.params.id));
  if (!v || v.deleted_at) return res.status(404).json({ error: 'Объявление не найдено' });
  const results = [];
  let pos = db.prepare('SELECT COALESCE(MAX(position), -1) m FROM photos WHERE villa_id = ?').get(v.id).m;
  const hasCover = !!db.prepare('SELECT 1 FROM photos WHERE villa_id = ? AND is_cover = 1').get(v.id);
  let first = !hasCover;
  for (const f of req.files || []) {
    try {
      const r = await images.processUpload(f.buffer);
      db.prepare('INSERT INTO photos (villa_id, file, width, height, position, is_cover, original_name) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(v.id, r.file, r.width, r.height, ++pos, first ? 1 : 0, String(f.originalname || '').slice(0, 200));
      first = false;
      results.push({ name: f.originalname, ok: true });
    } catch (e) {
      results.push({ name: f.originalname, ok: false, error: e.message });
    }
  }
  touch(v.id);
  res.json({ results, photos: photoJson(v.id) });
});

function loadPhoto(req, res) {
  const p = db.prepare('SELECT * FROM photos WHERE id = ?').get(Number(req.params.pid));
  if (!p) { res.status(404).json({ error: 'Фото не найдено' }); return null; }
  return p;
}
app.post('/admin/photos/:pid/cover', auth.requireAdmin, (req, res) => {
  const p = loadPhoto(req, res); if (!p) return;
  db.transaction(() => {
    db.prepare('UPDATE photos SET is_cover = 0 WHERE villa_id = ?').run(p.villa_id);
    db.prepare('UPDATE photos SET is_cover = 1 WHERE id = ?').run(p.id);
  })();
  touch(p.villa_id);
  res.json({ photos: photoJson(p.villa_id) });
});
app.post('/admin/photos/:pid/delete', auth.requireAdmin, (req, res) => {
  const p = loadPhoto(req, res); if (!p) return;
  db.prepare('DELETE FROM photos WHERE id = ?').run(p.id);
  images.removeFiles(p.file);
  if (p.is_cover) {
    const next = db.prepare('SELECT id FROM photos WHERE villa_id = ? ORDER BY position, id LIMIT 1').get(p.villa_id);
    if (next) db.prepare('UPDATE photos SET is_cover = 1 WHERE id = ?').run(next.id);
  }
  touch(p.villa_id);
  res.json({ photos: photoJson(p.villa_id) });
});
app.post('/admin/photos/:pid/alt', auth.requireAdmin, (req, res) => {
  const p = loadPhoto(req, res); if (!p) return;
  const lang = req.body.lang === 'en' ? 'en' : 'ru';
  const val = String(req.body.value || '').trim().slice(0, 200);
  db.prepare(`UPDATE photos SET alt_${lang} = ? WHERE id = ?`).run(val, p.id);
  res.json({ ok: true });
});
app.post('/admin/villas/:id/photos/order', auth.requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : [];
  const upd = db.prepare('UPDATE photos SET position = ? WHERE id = ? AND villa_id = ?');
  db.transaction(() => ids.forEach((pid, i) => upd.run(i, pid, id)))();
  touch(id);
  res.json({ photos: photoJson(id) });
});
app.get('/admin/api/areas', auth.requireAdmin, (req, res) => {
  const used = db.prepare(`SELECT DISTINCT area FROM villas WHERE area != ''`).all().map((r) => r.area);
  res.json([...new Set([...require('./lib/i18n').DISTRICTS.map((d) => d.area), ...used])].sort());
});

// ---------- Статьи ----------
function parseArticle(body, id) {
  const errors = {}; const d = {};
  for (const f of ['title_ru', 'title_en', 'excerpt_ru', 'excerpt_en', 'body_ru', 'body_en', 'author', 'sources', 'seo_title_ru', 'seo_title_en', 'seo_desc_ru', 'seo_desc_en']) {
    d[f] = String(body[f] ?? '').trim().slice(0, 60000);
  }
  d.status = body.status === 'published' ? 'published' : 'draft';
  if (!d.title_ru) errors.title_ru = 'Укажите заголовок';
  if (!d.author) errors.author = 'Укажите автора';
  if (d.status === 'published' && !d.body_ru) errors.body_ru = 'Для публикации нужен текст';
  let s = slugify(body.slug || '') || slugify(d.title_en || d.title_ru) || 'article';
  const base = s; let i = 2;
  while (db.prepare('SELECT id FROM articles WHERE slug = ? AND id != ?').get(s, id || 0)) s = `${base}-${i++}`;
  d.slug = s;
  return { data: d, errors };
}
app.get('/admin/articles', auth.requireAdmin, (req, res) => {
  res.type('html').send(adm.articlesList({ rows: db.prepare('SELECT * FROM articles ORDER BY updated_at DESC').all(), csrf: req.session.csrf, flash: flashFor(req) }));
});
app.get('/admin/articles/new', auth.requireAdmin, (req, res) => {
  res.type('html').send(adm.articleForm({ a: { status: 'draft' }, csrf: req.session.csrf, isNew: true }));
});
app.post('/admin/articles', auth.requireAdmin, (req, res) => {
  const { data, errors } = parseArticle(req.body);
  if (Object.keys(errors).length) return res.status(422).type('html').send(adm.articleForm({ a: data, errors, csrf: req.session.csrf, isNew: true }));
  const cols = Object.keys(data);
  const info = db.prepare(`INSERT INTO articles (${cols.join(',')}, published_at) VALUES (${cols.map((c) => '@' + c).join(',')}, CASE WHEN @status = 'published' THEN datetime('now') END)`).run(data);
  res.redirect(`/admin/articles/${info.lastInsertRowid}?ok=a_saved`);
});
app.get('/admin/articles/:id', auth.requireAdmin, (req, res) => {
  const a = db.prepare('SELECT * FROM articles WHERE id = ?').get(Number(req.params.id));
  if (!a) return res.status(404).send('Статья не найдена');
  res.type('html').send(adm.articleForm({ a, csrf: req.session.csrf, flash: flashFor(req) }));
});
app.post('/admin/articles/:id', auth.requireAdmin, (req, res) => {
  const a = db.prepare('SELECT * FROM articles WHERE id = ?').get(Number(req.params.id));
  if (!a) return res.status(404).send('Статья не найдена');
  const { data, errors } = parseArticle(req.body, a.id);
  if (Object.keys(errors).length) return res.status(422).type('html').send(adm.articleForm({ a: { ...a, ...data }, errors, csrf: req.session.csrf }));
  const set = Object.keys(data).map((c) => `${c} = @${c}`).join(', ');
  db.prepare(`UPDATE articles SET ${set}, updated_at = datetime('now'), published_at = CASE WHEN @status = 'published' AND published_at IS NULL THEN datetime('now') ELSE published_at END WHERE id = @id`).run({ ...data, id: a.id });
  res.redirect(`/admin/articles/${a.id}?ok=a_saved`);
});
app.post('/admin/articles/:id/delete', auth.requireAdmin, (req, res) => {
  db.prepare('DELETE FROM articles WHERE id = ?').run(Number(req.params.id));
  res.redirect('/admin/articles?ok=a_deleted');
});

// ---------- FAQ ----------
function faqData(b) {
  return {
    q_ru: String(b.q_ru || '').trim().slice(0, 300), a_ru: String(b.a_ru || '').trim().slice(0, 5000),
    q_en: String(b.q_en || '').trim().slice(0, 300), a_en: String(b.a_en || '').trim().slice(0, 5000),
    position: Math.max(0, parseInt(b.position, 10) || 0), published: b.published ? 1 : 0,
  };
}
app.get('/admin/faq', auth.requireAdmin, (req, res) => {
  res.type('html').send(adm.faqAdmin({ rows: db.prepare('SELECT * FROM faq ORDER BY position, id').all(), csrf: req.session.csrf, flash: flashFor(req) }));
});
app.post('/admin/faq', auth.requireAdmin, (req, res) => {
  const d = faqData(req.body);
  if (!d.q_ru) return res.redirect('/admin/faq');
  db.prepare('INSERT INTO faq (q_ru, a_ru, q_en, a_en, position, published) VALUES (@q_ru, @a_ru, @q_en, @a_en, @position, @published)').run(d);
  res.redirect('/admin/faq?ok=f_saved');
});
app.post('/admin/faq/:id', auth.requireAdmin, (req, res) => {
  const d = faqData(req.body);
  if (!d.q_ru) return res.redirect('/admin/faq');
  db.prepare(`UPDATE faq SET q_ru=@q_ru, a_ru=@a_ru, q_en=@q_en, a_en=@a_en, position=@position, published=@published, updated_at=datetime('now') WHERE id=@id`).run({ ...d, id: Number(req.params.id) });
  res.redirect('/admin/faq?ok=f_saved');
});
app.post('/admin/faq/:id/delete', auth.requireAdmin, (req, res) => {
  db.prepare('DELETE FROM faq WHERE id = ?').run(Number(req.params.id));
  res.redirect('/admin/faq?ok=f_deleted');
});

// ---------- Настройки ----------
app.get('/admin/settings', auth.requireAdmin, (req, res) => {
  res.type('html').send(adm.settingsForm({ s: getSettings(), csrf: req.session.csrf, flash: flashFor(req) }));
});
app.post('/admin/settings', auth.requireSession, (req, res, next) => {
  upload.fields([{ name: 'hero', maxCount: 1 }, { name: 'founder', maxCount: 1 }])(req, res, (err) => {
    if (err) { req.uploadError = err.code === 'LIMIT_FILE_SIZE' ? 'Файл больше 15 МБ' : 'Ошибка загрузки'; }
    next();
  });
}, auth.checkCsrf, async (req, res) => {
  const b = req.body; const errors = {};
  const s = {
    whatsapp: String(b.whatsapp || '').trim().slice(0, 40),
    telegram: String(b.telegram || '').trim().slice(0, 80),
    email: String(b.email || '').trim().slice(0, 120),
    about_ru: String(b.about_ru || '').trim().slice(0, 20000),
    about_en: String(b.about_en || '').trim().slice(0, 20000),
    founder_name_ru: String(b.founder_name_ru || '').trim().slice(0, 120),
    founder_name_en: String(b.founder_name_en || '').trim().slice(0, 120),
  };
  if (s.whatsapp && s.whatsapp.replace(/\D/g, '').length < 8) errors.whatsapp = 'Номер в международном формате, например +62...';
  if (s.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) errors.email = 'Проверьте формат email';
  if (s.telegram && !/^@?[A-Za-z0-9_]{4,32}$/.test(s.telegram.replace(/^https?:\/\/t\.me\//, ''))) errors.telegram = 'Только имя: @username';
  let heroFile = null, founderFile = null;
  const hf = req.files && req.files.hero && req.files.hero[0];
  const ff = req.files && req.files.founder && req.files.founder[0];
  if (req.uploadError) errors.hero = req.uploadError;
  if (hf && hf.size) { try { heroFile = (await images.processUpload(hf.buffer)).file; } catch (e) { errors.hero = e.message; } }
  if (ff && ff.size) { try { founderFile = (await images.processUpload(ff.buffer)).file; } catch (e) { errors.founder = e.message; } }
  const current = getSettings();
  if (Object.keys(errors).length) {
    return res.status(422).type('html').send(adm.settingsForm({ s: { ...current, ...s }, errors, csrf: req.session.csrf }));
  }
  for (const [k, v] of Object.entries(s)) setSetting(k, v);
  if (heroFile) { if (current.hero_image) images.removeFiles(current.hero_image); setSetting('hero_image', heroFile); }
  else if (b.hero_remove) { if (current.hero_image) images.removeFiles(current.hero_image); setSetting('hero_image', ''); }
  if (founderFile) { if (current.founder_image) images.removeFiles(current.founder_image); setSetting('founder_image', founderFile); }
  else if (b.founder_remove) { if (current.founder_image) images.removeFiles(current.founder_image); setSetting('founder_image', ''); }
  res.redirect('/admin/settings?ok=settings');
});

// ---------- 404 и ошибки ----------
app.use((req, res) => {
  if (req.path.startsWith('/admin')) return res.status(404).send('Не найдено');
  notFound(res, req.path.startsWith('/en') ? 'en' : 'ru');
});
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.too.large') return res.status(413).send('Слишком большой запрос');
  res.status(500).send('Ошибка сервера');
});

const PORT = Number(process.env.PORT) || 3000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`BaliLocal: http://localhost:${PORT}`);
    if (!auth.credentialsConfigured()) console.warn('Вход в админку не настроен: задайте ADMIN_USER и ADMIN_PASSWORD_HASH (npm run hash-password).');
  });
}
module.exports = app;
