'use strict';
const asset = require('../lib/assets');
const { esc, richText, plain, formatPrice, formatNum, formatDate, digits, tgHandle } = require('../lib/util');
const { PATHS, T, areaName, DISTRICTS, LANGS, LANG_NAMES, pick } = require('../lib/i18n');
const img = require('../lib/images');

const ICON = {
  bed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-6.5A2.5 2.5 0 0 1 5.5 9h13A2.5 2.5 0 0 1 21 11.5V18M3 15h18M6 9V6.5h4.5V9m3 0V6.5H18V9" /></svg>',
  bath: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2Zm2 0V6a2 2 0 0 1 3.6-1.2M7 19l-1 2m12-2 1 2" /></svg>',
  house: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v9H4v-9Zm6 9v-5h4v5" /></svg>',
  land: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18v10H3zM3 12h4m4 0h2m4 0h4M12 7v2m0 6v2" /></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" /></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19.5 6 16a7.5 7.5 0 1 1 2.8 2.7L5 19.5Z" /><path d="M9.5 9.2c.2 2.3 2.6 4.7 4.9 5 .5 0 1.3-.7 1.4-1.2l-1.5-.8-.8.8c-.9-.4-1.9-1.4-2.3-2.3l.8-.8-.8-1.5c-.5.1-1.3.8-1.2 1.3Z" /></svg>',
  tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m20.5 4.5-17 6.6 5.6 2 2 5.9 3-3.6 4.4 3.3 2-14.2Zm-11.4 8.6 8.2-5.6-6.3 6.8" /></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6h17v12h-17zM4 6.5l8 6.5 8-6.5" /></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>',
};

// Атмосферные фото бренда (public/img, лицензия Unsplash) - не фото объектов каталога
function brandImg(name, { sizes = '100vw', eager = false, cls = '' } = {}) {
  return `<img class="${cls}" src="/static/img/${name}-1600.webp" srcset="/static/img/${name}-800.webp 800w, /static/img/${name}-1600.webp 1600w, /static/img/${name}-2400.webp 2400w" sizes="${sizes}" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

function villaUrl(v, lang) { return `${PATHS[lang][v.deal_type]}${v.slug}/`; }
function articleUrl(a, lang) { return `${PATHS[lang].articles}${a.slug}/`; }

function statusLabel(v, t) {
  if (v.status === 'reserved') return { cls: 'reserved', text: t.st_reserved };
  if (v.status === 'closed') return { cls: 'closed', text: v.deal_type === 'sale' ? t.st_closed_sale : t.st_closed_rent };
  return { cls: 'available', text: t.st_published };
}

function priceText(v, t, lang) {
  if (v.price_on_request || v.price === null) return { main: t.price_on_request, per: '' };
  const per = v.deal_type === 'rent' && v.rent_period ? t['per_' + v.rent_period] : '';
  return { main: formatPrice(v.price, v.currency, lang), per };
}

function tr(v, field, lang) { return pick(v, field, lang); }
function locText(v, lang) {
  if (!v.show_area) return T[lang].bali_indonesia.split(',')[0];
  const detail = lang === 'ru' ? v.location_public : (v['location_public_' + lang] || v.location_public_en || (lang === 'uk' ? v.location_public : ''));
  return [areaName(v.area, lang), detail].filter(Boolean).join(', ');
}

function picture(photo, alt, { sizes = '(min-width: 1100px) 33vw, (min-width: 700px) 50vw, 100vw', eager = false, cls = '', label = '' } = {}) {
  if (!photo) {
    return `<div class="ph-empty ${cls}" role="img" aria-label="${esc(alt)}"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" /><path d="M7 20c3-2 6-2 9 0s6 2 9 0M9 15.5c2.3-1.4 4.6-1.4 7 0s4.7 1.4 7 0" /></svg>${label ? `<span>${esc(label)}</span>` : ''}</div>`;
  }
  return `<img class="${cls}" src="${img.src(photo.file, 960)}" srcset="${img.srcset(photo.file)}" sizes="${sizes}" width="${photo.width || 1600}" height="${photo.height || 1067}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

function photoAlt(p, v, lang, i, n) {
  const a = lang === 'ru' ? p.alt_ru : lang === 'en' ? (p.alt_en || '') : '';
  if (a) return a;
  const title = tr(v, 'title', lang);
  return `${title} - ${T[lang].photo_of(i, n).toLowerCase()}`;
}

function specs(v, t, lang) {
  const out = [];
  if (v.bedrooms !== null && v.bedrooms !== undefined) out.push(`<li>${ICON.bed}<span>${v.bedrooms}<span class="sr"> ${t.bedrooms}</span></span></li>`);
  if (v.bathrooms !== null && v.bathrooms !== undefined) out.push(`<li>${ICON.bath}<span>${v.bathrooms}<span class="sr"> ${t.bathrooms}</span></span></li>`);
  if (v.building_area) out.push(`<li>${ICON.house}<span>${formatNum(v.building_area, lang)} ${t.m2}<span class="sr"> ${t.building}</span></span></li>`);
  if (v.land_area) out.push(`<li>${ICON.land}<span>${formatNum(v.land_area, lang)} ${t.m2}<span class="sr"> ${t.land}</span></span></li>`);
  return out.length ? `<ul class="specs">${out.join('')}</ul>` : '';
}

function card(v, lang, { eager = false } = {}) {
  const t = T[lang];
  const pr = priceText(v, t, lang);
  const title = tr(v, 'title', lang);
  const facts = [];
  if (v.bedrooms) facts.push(t.beds_short(v.bedrooms));
  if (v.building_area) facts.push(`${formatNum(v.building_area, lang)} ${t.m2}`);
  if (v.land_area) facts.push(`${t.land_word} ${formatNum(v.land_area, lang)} ${t.m2}`);
  const st = v.is_example ? { text: t.example_flag } : (v.status === 'published' ? null : statusLabel(v, t));
  const termM = v.min_term ? (v.min_term_unit === 'day' ? v.min_term / 30 : v.min_term_unit === 'year' ? v.min_term * 12 : v.min_term) : '';
  const am = JSON.parse(v.amenities || '[]');
  const data = `data-area="${esc(v.show_area ? v.area : '')}" data-price="${v.price_on_request ? '' : (v.price ?? '')}" data-beds="${v.bedrooms ?? ''}" data-bld="${v.building_area ?? ''}" data-land="${v.land_area ?? ''}" data-pool="${am.includes('pool') ? 1 : 0}" data-own="${esc(v.ownership || '')}" data-period="${esc(v.rent_period || '')}" data-term="${termM}" data-avail="${v.status === 'published' ? 1 : 0}" data-type="${esc(v.property_type)}" data-date="${esc(v.published_at || '')}"`;
  return `<article class="card${v.status === 'closed' ? ' is-closed' : ''}" ${data}>
    <a class="card-link" href="${villaUrl(v, lang)}">
      <div class="card-media">
        ${picture(v.cover, v.cover ? photoAlt(v.cover, v, lang, 1, 1) : title, { eager, sizes: '(min-width: 1100px) 31vw, (min-width: 700px) 46vw, 92vw', label: t.no_photo })}
        ${st ? `<span class="card-flag${v.is_example ? ' is-example' : ''}">${esc(st.text)}</span>` : ''}
      </div>
      <div class="card-body">
        <p class="card-loc" title="${esc(locText(v, lang))}">${esc(locText(v, lang))}</p>
        <h3 class="card-title" title="${esc(title)}">${esc(title)}</h3>
        <p class="card-line"><span class="card-price">${esc(pr.main)}${pr.per ? ` <small>${esc(pr.per)}</small>` : ''}</span>${facts.length ? `<span class="card-facts" title="${esc(facts.join(' · '))}">${facts.map(esc).join(' · ')}</span>` : ''}</p>
      </div>
    </a>
  </article>`;
}

function mapUrl(addr) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr); }
function officeBlock(settings, t) {
  if (!settings.office_address) return '';
  return `<div class="office"><p class="office-k">${ICON.pin}${t.office}</p><address>${esc(settings.office_address)}</address><a class="link-arrow" href="${mapUrl(settings.office_address)}" target="_blank" rel="noopener">${t.show_map} ${ICON.arrow}</a></div>`;
}

function contactLinks(settings, lang, { villa, url } = {}) {
  const t = T[lang];
  const wa = digits((villa && villa.contact_whatsapp) || settings.whatsapp);
  const tg = tgHandle((villa && villa.contact_telegram) || settings.telegram);
  const email = ((villa && villa.contact_email) || settings.email || '').trim();
  let text = '';
  if (villa) text = villa.is_example ? t.example_msg(tr(villa, 'title', lang), url) : t.msg_template(tr(villa, 'title', lang), villa.deal_type === 'sale' ? t.deal_sale.toLowerCase() : t.deal_rent.toLowerCase(), url);
  return {
    wa: wa ? `https://wa.me/${wa}${text ? '?text=' + encodeURIComponent(text) : ''}` : '',
    tg: tg ? `https://t.me/${tg}${text ? '?text=' + encodeURIComponent(text) : ''}` : '',
    email: email ? `mailto:${email}${villa ? '?subject=' + encodeURIComponent('BaliLocal: ' + tr(villa, 'title', lang)) + '&body=' + encodeURIComponent(text) : ''}` : '',
    waNumber: wa, tgHandle: tg, emailAddr: email,
  };
}

// ---------- Каркас страницы ----------
function layout(ctx, body) {
  const { lang, settings, title, description, canonical, alternates = {}, jsonld = [], noindex = false, section = '', ogImage = '', preview = false, nav = {}, hero = false } = ctx;
  const t = T[lang];
  const site = (settings.site_url || '').replace(/\/$/, '');
  const P = PATHS[lang];
  const c = contactLinks(settings, lang);
  const langHref = (l) => alternates[l] || PATHS[l].home;
  const langLinks = (cls) => LANGS.map((l) => l === lang
    ? `<span class="${cls} is-current" aria-current="true" title="${LANG_NAMES[l]}">${l.toUpperCase()}</span>`
    : `<a class="${cls}" href="${langHref(l)}" hreflang="${l}" lang="${l}" title="${LANG_NAMES[l]}">${l.toUpperCase()}</a>`).join('');
  const link = (key, label) => `<a href="${P[key]}"${section === key ? ' aria-current="page"' : ''}>${label}</a>`;
  const navLinks = [
    link('sale', t.nav_sale), link('rent', t.nav_rent), link('areas', t.nav_areas),
    nav.articles ? link('articles', t.nav_articles) : '',
    nav.faq ? link('faq', t.nav_faq) : '',
    link('about', t.nav_about), link('contacts', t.nav_contacts),
  ].join('');
  const alt = Object.entries(alternates).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${site}${u}">`).join('\n  ') +
    ((alternates.en || alternates.ru) ? `\n  <link rel="alternate" hreflang="x-default" href="${site}${alternates.en || alternates.ru}">` : '');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${noindex || preview ? '<meta name="robots" content="noindex, nofollow">' : ''}
  ${canonical ? `<link rel="canonical" href="${site}${canonical}">` : ''}
  ${alt}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="BaliLocal">
  <meta property="og:locale" content="${t.locale}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  ${canonical ? `<meta property="og:url" content="${site}${canonical}">` : ''}
  ${ogImage ? `<meta property="og:image" content="${site}${ogImage}">` : ''}
  <meta name="theme-color" content="#161616">
  <link rel="icon" href="/static/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/static/fonts/manrope-cyrillic-600-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${asset.v('site.css')}">
  ${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n  ')}
</head>
<body class="page-${esc(section || 'other')} ${hero ? 'has-hero' : 'no-hero'}">
  <a class="skip" href="#main">${t.skip}</a>
  ${preview ? `<div class="preview-bar" role="status">${t.preview_banner}</div>` : ''}
  <header class="site-header">
    <div class="wrap header-in">
      <a class="logo" href="${P.home}" aria-label="BaliLocal">
        <svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" /><path d="M7 20c3-2 6-2 9 0s6 2 9 0M9 15.5c2.3-1.4 4.6-1.4 7 0s4.7 1.4 7 0" /><circle class="dot" cx="22" cy="9.5" r="2.4" /></svg>
        <span>Bali<b>Local</b></span>
      </a>
      <nav class="main-nav" id="main-nav" aria-label="${t.menu}">
        ${navLinks}
        <span class="nav-langs" role="group" aria-label="${t.lang_label}">${langLinks('nav-lang')}</span>
      </nav>
      <div class="header-actions">
        <details class="lang-menu"><summary aria-label="${t.lang_label}: ${LANG_NAMES[lang]}">${lang.toUpperCase()}</summary><div class="lang-list">${LANGS.map((l) => l === lang ? `<span class="is-current">${LANG_NAMES[l]}</span>` : `<a href="${langHref(l)}" hreflang="${l}" lang="${l}">${LANG_NAMES[l]}</a>`).join('')}</div></details>
        ${c.wa ? `<a class="icon-btn icon-wa" href="${c.wa}" target="_blank" rel="noopener" aria-label="WhatsApp" title="WhatsApp">${ICON.wa}</a>` : ''}
        ${c.tg ? `<a class="icon-btn icon-tg" href="${c.tg}" target="_blank" rel="noopener" aria-label="Telegram" title="Telegram @${esc(c.tgHandle)}">${ICON.tg}</a>` : ''}
        <button class="menu-btn" type="button" aria-expanded="false" aria-controls="main-nav"><span class="sr">${t.menu}</span><i></i><i></i></button>
      </div>
    </div>
  </header>
  <main id="main">
${body}
  </main>
  <footer class="site-footer">
    <div class="wrap footer-in">
      <div class="footer-brand">
        <a class="logo logo-light" href="${P.home}"><svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" /><path d="M7 20c3-2 6-2 9 0s6 2 9 0M9 15.5c2.3-1.4 4.6-1.4 7 0s4.7 1.4 7 0" /><circle class="dot" cx="22" cy="9.5" r="2.4" /></svg><span>Bali<b>Local</b></span></a>
        <p>${t.footer_note}</p>
      </div>
      <nav class="footer-nav" aria-label="Footer">
        <a href="${P.sale}">${t.nav_sale}</a><a href="${P.rent}">${t.nav_rent}</a><a href="${P.areas}">${t.nav_areas}</a>
        ${nav.articles ? `<a href="${P.articles}">${t.nav_articles}</a>` : ''}${nav.faq ? `<a href="${P.faq}">${t.nav_faq}</a>` : ''}
        <a href="${P.about}">${t.nav_about}</a><a href="${P.contacts}">${t.nav_contacts}</a>
      </nav>
      <div class="footer-contacts">
        ${c.wa ? `<a href="${c.wa}" target="_blank" rel="noopener">${ICON.wa} WhatsApp</a>` : ''}
        ${c.tg ? `<a href="${c.tg}" target="_blank" rel="noopener">${ICON.tg} Telegram</a>` : ''}
        ${c.email ? `<a href="${c.email}">${ICON.mail} ${esc(c.emailAddr)}</a>` : ''}
        ${settings.office_address ? `<a class="footer-addr" href="${mapUrl(settings.office_address)}" target="_blank" rel="noopener">${ICON.pin} ${esc(settings.office_address)}</a>` : ''}
      </div>
    </div>
    <div class="wrap footer-base"><span>© ${new Date().getFullYear()} BaliLocal</span><span class="footer-langs">${LANGS.map((l) => l === lang ? `<span>${LANG_NAMES[l]}</span>` : `<a href="${langHref(l)}" hreflang="${l}" lang="${l}">${LANG_NAMES[l]}</a>`).join('')}</span></div>
  </footer>
  <div class="float-btns">
    ${c.tg ? `<a class="float-tg" href="${c.tg}" target="_blank" rel="noopener" aria-label="Telegram">${ICON.tg}</a>` : ''}
    ${c.wa ? `<a class="wa-float" href="${c.wa}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>` : ''}
  </div>
  <script src="${asset.v('site.js')}" defer></script>
</body>
</html>`;
}

function crumbs(items, site) {
  const html = `<nav class="crumbs" aria-label="Breadcrumbs"><ol>${items.map((it, i) =>
    i === items.length - 1 ? `<li aria-current="page">${esc(it.name)}</li>` : `<li><a href="${it.url}">${esc(it.name)}</a></li>`).join('')}</ol></nav>`;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site + it.url })) };
  return { html, ld };
}

// ---------- Главная ----------
function home(ctx) {
  const { lang, settings, latestSale, latestRent, counts, articles, faqs } = ctx;
  const t = T[lang]; const P = PATHS[lang];
  const c = contactLinks(settings, lang);
  const slides = settings.hero_image
    ? `<div class="hero-slide is-active"><img src="${img.src(settings.hero_image, 1600)}" srcset="${img.srcset(settings.hero_image)}" sizes="100vw" alt="" fetchpriority="high"></div>`
    : ['hero-1', 'hero-2', 'hero-3'].map((n, i) => `<div class="hero-slide${i === 0 ? ' is-active' : ''}">${brandImg(n, { eager: i === 0 })}</div>`).join('');
  const nSlides = settings.hero_image ? 1 : 3;
  const dir = (deal) => `<a class="dir dir-${deal}" href="${P[deal]}">
      <div class="dir-media">${brandImg(deal, { sizes: '(min-width: 800px) 50vw, 100vw' })}</div>
      <div class="dir-text">
        <span class="dir-k">${deal === 'sale' ? t.sale_kicker : t.rent_kicker}${counts[deal] ? ` · ${t.found(counts[deal])}` : ''}</span>
        <span class="dir-t">${deal === 'sale' ? t.choose_sale_t : t.choose_rent_t}</span>
        <span class="dir-d">${deal === 'sale' ? t.choose_sale_d : t.choose_rent_d}</span>
        <span class="dir-cta">${t.open_catalog} ${ICON.arrow}</span>
      </div>
    </a>`;
  const strip = (rows, deal, label) => rows.length ? `
  <section class="sheet">
    <div class="wrap">
      <div class="section-head reveal"><h2 class="h2">${label}</h2><a class="link-arrow" href="${P[deal]}">${t.see_all} ${ICON.arrow}</a></div>
      <div class="rail" data-rail><div class="rail-track">${rows.map((v) => card(v, lang)).join('')}</div></div>
    </div>
  </section>` : '';

  return `
  <section class="hero" data-hero>
    <div class="hero-slides">${slides}</div>
    <div class="wrap hero-in">
      <h1 class="display hero-title">${t.hero_title_1} <span class="accent-word">${t.hero_title_2}</span></h1>
      <p class="lead hero-lead">${t.hero_lead}</p>
      <p class="hero-actions"><a class="btn btn-accent" href="${P.sale}">${t.nav_sale}</a><a class="btn btn-outline-light" href="${P.rent}">${t.nav_rent}</a></p>
    </div>
    ${nSlides > 1 ? `<div class="hero-dots" aria-hidden="true">${Array.from({ length: nSlides }, (_, i) => `<i${i === 0 ? ' class="is-active"' : ''}><b></b></i>`).join('')}</div>` : ''}
  </section>

  <section class="dirs">${dir('sale')}${dir('rent')}</section>
  ${strip(latestSale, 'sale', t.latest_sale)}
  ${strip(latestRent, 'rent', t.latest_rent)}

  <section class="sheet">
    <div class="wrap">
      <div class="split reveal">
        <h2 class="h2">${t.diff_title}</h2>
        <p class="lead-sm">${t.diff_lead}</p>
      </div>
      <div class="compare reveal" role="table" aria-label="${esc(t.diff_title)}">
        <div class="compare-row compare-head" role="row"><span role="columnheader"></span><a role="columnheader" href="${P.sale}">${t.nav_sale}</a><a role="columnheader" href="${P.rent}">${t.nav_rent}</a></div>
        ${t.diff_rows.map((r, i) => `<div class="compare-row" role="row"><span class="compare-k" role="rowheader">${r}</span><span role="cell">${t.diff_sale[i]}</span><span role="cell">${t.diff_rent[i]}</span></div>`).join('')}
      </div>
    </div>
  </section>

  <section class="section districts">
    <div class="wrap">
      <div class="section-head reveal"><div><h2 class="h2">${t.districts_title}</h2><p class="lead-sm">${t.districts_lead}</p></div><a class="link-arrow" href="${P.areas}">${t.all_areas} ${ICON.arrow}</a></div>
      <div class="rail" data-rail><div class="rail-track district-track">${DISTRICTS.map((d) => districtCard(d, lang)).join('')}</div></div>
    </div>
  </section>

  <section class="photo-band" aria-hidden="true"><div class="photo-band-img" data-parallax>${brandImg('terraces')}</div></section>

  <section class="section">
    <div class="wrap steps-wrap">
      <div class="steps-media reveal-img">${brandImg('bedroom', { sizes: '(min-width: 900px) 45vw, 100vw' })}</div>
      <div class="steps-text">
        <h2 class="h2 reveal">${t.steps_title}</h2>
        <p class="lead-sm reveal">${t.steps_lead}</p>
        <ol class="steps">${t.steps.map(([h, d], i) => `<li class="reveal"><span class="step-n">0${i + 1}</span><div><h3>${h}</h3><p>${d}</p></div></li>`).join('')}</ol>
      </div>
    </div>
  </section>
  ${articles.length ? `<section class="sheet"><div class="wrap"><div class="section-head"><h2 class="h2">${t.articles_title}</h2><a class="link-arrow" href="${P.articles}">${t.see_all} ${ICON.arrow}</a></div>
    <div class="grid posts">${articles.map((a) => postCard(a, lang)).join('')}</div></div></section>` : ''}
  ${faqs.length ? `<section class="sheet"><div class="wrap narrow"><h2 class="h2">${t.faq_title}</h2>${faqList(faqs.slice(0, 5), lang)}
    <p><a class="link-arrow" href="${P.faq}">${t.see_all} ${ICON.arrow}</a></p></div></section>` : ''}
  ${contactBand(c, t)}`;
}

function districtCard(d, lang, { full = false } = {}) {
  const t = T[lang]; const P = PATHS[lang];
  const [name, text] = d[lang];
  const q = '?area=' + encodeURIComponent(d.area);
  return `<article class="district card">
    <a class="district-img" href="${P.sale}${q}" tabindex="-1" aria-hidden="true">${brandImg('district-' + d.key, { sizes: full ? '(min-width: 900px) 33vw, 100vw' : '(min-width: 900px) 26vw, 80vw' })}</a>
    <h3><a href="${P.sale}${q}">${esc(name)}</a></h3>
    <p>${esc(text)}</p>
    <p class="district-links"><a class="link-arrow" href="${P.sale}${q}">${t.area_buy} ${ICON.arrow}</a><a class="link-arrow" href="${P.rent}${q}">${t.area_rent} ${ICON.arrow}</a></p>
  </article>`;
}

function areasPage(ctx) {
  const { lang, crumbsHtml, settings } = ctx; const t = T[lang];
  return `<section class="page-head"><div class="wrap">${crumbsHtml}<h1 class="h1">${t.districts_title}</h1><p class="lead-sm">${t.areas_page_lead}</p></div></section>
  <section class="section section-areas"><div class="wrap"><div class="grid cards district-grid">${DISTRICTS.map((d) => districtCard(d, lang, { full: true })).join('')}</div></div></section>
  ${contactBand(contactLinks(settings, lang), t)}`;
}

function contactBand(c, t) {
  if (!c.wa && !c.tg && !c.email) return '';
  return `<section class="band">
    <div class="band-img" data-parallax>${brandImg('jungle-pool')}</div>
    <div class="wrap band-in reveal">
      <h2 class="h2">${t.contact_band_t}</h2>
      <p>${t.contact_band_d}</p>
      <div class="band-actions">
        ${c.wa ? `<a class="btn btn-accent" href="${c.wa}" target="_blank" rel="noopener">${ICON.wa}${t.write_whatsapp}</a>` : ''}
        ${c.tg ? `<a class="btn btn-tg" href="${c.tg}" target="_blank" rel="noopener">${ICON.tg}Telegram</a>` : ''}
        ${c.email ? `<a class="btn btn-outline-light" href="${c.email}">${ICON.mail}Email</a>` : ''}
      </div>
    </div>
  </section>`;
}

// ---------- Каталог ----------
function catalog(ctx) {
  const { lang, deal, result, areas, q, settings, crumbsHtml, totalAll } = ctx;
  const t = T[lang]; const P = PATHS[lang];
  const sel = (name, val) => (String(q[name] || '') === String(val) ? ' selected' : '');
  const chk = (name) => (q[name] === '1' ? ' checked' : '');
  const other = deal === 'sale' ? 'rent' : 'sale';
  const qs = (page) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries(q)) if (v && k !== 'page') u.set(k, v); if (page > 1) u.set('page', page); const s = u.toString(); return s ? '?' + s : ''; };
  const active = Object.entries(q).filter(([k, v]) => v && !['page', 'sort'].includes(k)).length;

  const filters = `<form class="filters" method="get" action="${P[deal]}" id="filters">
      <div class="f-row">
        <label class="f"><span>${t.f_area}</span><select name="area"><option value="">${t.f_any}</option>${areas.map((a) => `<option value="${esc(a)}"${sel('area', a)}>${esc(areaName(a, lang))}</option>`).join('')}</select></label>
        <fieldset class="f f-range"><legend>${t.f_price}</legend>
          <input type="number" inputmode="numeric" min="0" name="pmin" value="${esc(q.pmin || '')}" placeholder="${t.f_from}" aria-label="${t.f_price} ${t.f_from}">
          <input type="number" inputmode="numeric" min="0" name="pmax" value="${esc(q.pmax || '')}" placeholder="${t.f_to}" aria-label="${t.f_price} ${t.f_to}">
        </fieldset>
        <label class="f"><span>${t.f_bedrooms}</span><select name="beds"><option value="">${t.f_any}</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}"${sel('beds', n)}>${n}+</option>`).join('')}</select></label>
        ${deal === 'sale'
          ? `<label class="f"><span>${t.f_ownership}</span><select name="own"><option value="">${t.f_any}</option><option value="leasehold"${sel('own', 'leasehold')}>${t.own.leasehold}</option><option value="freehold"${sel('own', 'freehold')}>${t.own.freehold}</option></select></label>`
          : `<label class="f"><span>${t.f_period}</span><select name="period"><option value="">${t.f_any}</option><option value="night"${sel('period', 'night')}>${t.per_night}</option><option value="month"${sel('period', 'month')}>${t.per_month}</option><option value="year"${sel('period', 'year')}>${t.per_year}</option></select></label>`}
      </div>
      <details class="f-more"${active > 3 ? ' open' : ''}>
        <summary>${t.f_filters}${active ? ` <span class="pill">${active}</span>` : ''}</summary>
        <div class="f-row">
          <label class="f"><span>${t.f_type}</span><select name="type"><option value="">${t.f_any}</option>${Object.entries(t.types).map(([k, v]) => `<option value="${k}"${sel('type', k)}>${v}</option>`).join('')}</select></label>
          <label class="f"><span>${t.f_building}</span><input type="number" inputmode="numeric" min="0" name="bld" value="${esc(q.bld || '')}"></label>
          <label class="f"><span>${t.f_land}</span><input type="number" inputmode="numeric" min="0" name="land" value="${esc(q.land || '')}"></label>
          ${deal === 'rent' ? `<label class="f"><span>${t.f_term}</span><select name="term"><option value="">${t.f_any}</option>${[1, 3, 6, 12].map((n) => `<option value="${n}"${sel('term', n)}>${n} ${t.units.month}</option>`).join('')}</select></label>` : ''}
          <label class="f-check"><input type="checkbox" name="pool" value="1"${chk('pool')}><span>${t.f_pool}</span></label>
          <label class="f-check"><input type="checkbox" name="avail" value="1"${chk('avail')}><span>${t.f_available}</span></label>
        </div>
        <p class="f-note">${t.f_currency_note}</p>
      </details>
      <div class="f-actions">
        <button class="btn btn-dark" type="submit">${t.f_apply}</button>
        ${active ? `<a class="btn btn-text" href="${P[deal]}">${t.f_reset}</a>` : ''}
      </div>
    </form>`;

  let list;
  if (!totalAll) {
    const c = contactLinks(settings, lang);
    list = `<div class="empty"><h2>${t.empty_catalog_t}</h2><p>${t.empty_catalog_d}</p><div class="empty-actions">${c.wa ? `<a class="btn btn-accent" href="${c.wa}" target="_blank" rel="noopener">${ICON.wa}${t.write_whatsapp}</a>` : ''}${c.tg ? `<a class="btn btn-tg" href="${c.tg}" target="_blank" rel="noopener">${ICON.tg}Telegram</a>` : ''}</div></div>`;
  } else if (!result.total) {
    const c = contactLinks(settings, lang);
    list = `<div class="empty"><h2>${t.empty_t}</h2><p>${t.empty_d}</p><div class="empty-actions"><a class="btn btn-dark" href="${P[deal]}">${t.f_reset}</a>${c.wa ? `<a class="btn btn-accent" href="${c.wa}" target="_blank" rel="noopener">${ICON.wa}WhatsApp</a>` : ''}${c.tg ? `<a class="btn btn-tg" href="${c.tg}" target="_blank" rel="noopener">${ICON.tg}Telegram</a>` : ''}</div></div>`;
  } else {
    list = `<div class="grid cards">${result.rows.map((v, i) => card(v, lang, { eager: i < 3 })).join('')}</div>
    ${result.pages > 1 ? `<nav class="pager" aria-label="${t.page}">
      ${result.page > 1 ? `<a href="${P[deal]}${qs(result.page - 1)}" rel="prev">${t.prev}</a>` : '<span></span>'}
      <span>${t.page} ${result.page} / ${result.pages}</span>
      ${result.page < result.pages ? `<a href="${P[deal]}${qs(result.page + 1)}" rel="next">${t.next}</a>` : '<span></span>'}
    </nav>` : ''}`;
  }

  return `
  <section class="cat-hero">
    <div class="cat-hero-img">${brandImg(deal, { eager: true })}</div>
  </section>
  <section class="cat-head">
    <div class="wrap">
      ${crumbsHtml}
      <div class="cat-title">
        <div>
                    <h1 class="h1">${deal === 'sale' ? t.sale_title : t.rent_title}</h1>
          <p class="lead-sm">${deal === 'sale' ? t.sale_lead : t.rent_lead}</p>
        </div>
        <div class="deal-switch" role="navigation" aria-label="${t.deal_sale} / ${t.deal_rent}">
          <a href="${P.sale}"${deal === 'sale' ? ' aria-current="page"' : ''}>${t.deal_sale}</a>
          <a href="${P.rent}"${deal === 'rent' ? ' aria-current="page"' : ''}>${t.deal_rent}</a>
        </div>
      </div>
      ${totalAll ? filters : ''}
    </div>
  </section>
  <section class="sheet sheet-list">
    <div class="wrap">
      ${totalAll && result.total ? `<div class="list-bar"><p class="count" aria-live="polite">${t.found(result.total)}</p>
        <label class="sort"><span>${t.sort}</span><select name="sort" form="filters" data-autosubmit>
          <option value="new"${sel('sort', 'new')}>${t.sort_new}</option>
          <option value="price_asc"${sel('sort', 'price_asc')}>${t.sort_price_asc}</option>
          <option value="price_desc"${sel('sort', 'price_desc')}>${t.sort_price_desc}</option>
          <option value="area"${sel('sort', 'area')}>${t.sort_area}</option>
        </select></label></div>` : ''}
      ${list}
      <p class="switch-note">${deal === 'sale' ? t.switch_to_rent : t.switch_to_sale} <a class="link-arrow" href="${P[other]}">${other === 'sale' ? t.nav_sale : t.nav_rent} ${ICON.arrow}</a></p>
    </div>
  </section>`;
}

// ---------- Страница виллы ----------
function villa(ctx) {
  const { lang, v, photos, settings, crumbsHtml, similar, url } = ctx;
  const t = T[lang]; const P = PATHS[lang];
  const st = statusLabel(v, t);
  const pr = priceText(v, t, lang);
  const title = tr(v, 'title', lang);
  const summary = tr(v, 'summary', lang);
  const desc = tr(v, 'description', lang);
  const am = JSON.parse(v.amenities || '[]');
  const c = contactLinks(settings, lang, { villa: v, url });
  const n = photos.length;

  const gallery = n ? `<div class="gallery g-${Math.min(n, 5)}" data-gallery>
      ${photos.slice(0, 5).map((p, i) => `<button class="g-item" type="button" data-open="${i}" aria-label="${esc(t.photo_of(i + 1, n))}">
        ${picture(p, photoAlt(p, v, lang, i + 1, n), { eager: i === 0, sizes: i === 0 ? '(min-width: 900px) 60vw, 100vw' : '(min-width: 900px) 20vw, 50vw' })}</button>`).join('')}
      ${n > 1 ? `<button class="g-all btn btn-light btn-sm" type="button" data-open="0">${ICON.grid}${t.gallery_all(n)}</button>` : ''}
    </div>
    <dialog class="lightbox" aria-label="${esc(title)}">
      <div class="lb-top"><span class="lb-count" aria-live="polite"></span><button class="lb-close" type="button" aria-label="${t.close}">×</button></div>
      <div class="lb-stage">${photos.map((p, i) => `<figure class="lb-slide" data-i="${i}"><img data-src="${img.src(p.file, 1600)}" alt="${esc(photoAlt(p, v, lang, i + 1, n))}"></figure>`).join('')}</div>
      <button class="lb-prev" type="button" aria-label="${t.prev}">‹</button><button class="lb-next" type="button" aria-label="${t.next}">›</button>
    </dialog>` : `<div class="gallery g-0">${picture(null, title, { label: t.no_photo })}</div>`;

  const facts = [];
  facts.push([t.type, t.types[v.property_type] || v.property_type]);
  if (v.bedrooms !== null) facts.push([t.bedrooms, v.bedrooms]);
  if (v.bathrooms !== null) facts.push([t.bathrooms, v.bathrooms]);
  if (v.building_area) facts.push([t.building, `${formatNum(v.building_area, lang)} ${t.m2}`]);
  if (v.land_area) facts.push([t.land, `${formatNum(v.land_area, lang)} ${t.m2}`]);
  if (v.deal_type === 'sale' && v.ownership) facts.push([t.ownership, t.own[v.ownership]]);
  if (v.deal_type === 'sale' && v.lease_years) facts.push([t.lease_years, `${v.lease_years} ${t.years}`]);
  if (v.deal_type === 'rent' && v.min_term) facts.push([t.min_term, `${v.min_term} ${t.units[v.min_term_unit] || ''}`]);

  const terms = v.deal_type === 'sale' ? tr(v, 'sale_terms', lang) : tr(v, 'rent_terms', lang);
  const note = v.is_example ? t.example_note : v.status === 'closed' ? (v.deal_type === 'sale' ? t.closed_note_sale : t.closed_note_rent) : v.status === 'reserved' ? t.reserved_note : '';

  return `
  <article class="villa">
    <div class="wrap">
      ${crumbsHtml}
      <header class="villa-head">
        <div>
          <p class="villa-tags"><span class="tag tag-${v.deal_type}">${v.deal_type === 'sale' ? t.deal_sale : t.deal_rent}</span>${v.is_example ? `<span class="tag tag-example">${t.example_flag}</span>` : `<span class="badge badge-${st.cls} badge-inline">${st.text}</span>`}</p>
          <h1 class="h1">${esc(title)}</h1>
          <p class="villa-loc">${ICON.pin}${esc(locText(v, lang))}</p>
        </div>
        <div class="villa-price"><strong>${esc(pr.main)}</strong>${pr.per ? `<span>${esc(pr.per)}</span>` : ''}</div>
      </header>
      ${gallery}
    </div>
    <div class="sheet villa-sheet"><div class="wrap">
      <div class="villa-grid">
        <div class="villa-main">
          ${note ? `<p class="notice${v.is_example ? ' notice-example' : ''}">${note}${v.is_example ? '' : ` <a href="${P[v.deal_type]}">${t.back_to}</a>`}</p>` : ''}
          ${summary ? `<p class="lead villa-summary">${esc(summary)}</p>` : ''}
          ${specs(v, t, lang)}
          ${desc ? `<section class="block"><h2 class="h3">${t.description}</h2><div class="prose">${richText(desc)}</div></section>` : ''}
          <section class="block"><h2 class="h3">${t.features}</h2><dl class="facts">${facts.map(([k, val]) => `<div><dt>${k}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl></section>
          ${am.length ? `<section class="block"><h2 class="h3">${t.amenities}</h2><ul class="amen">${am.map((a) => `<li>${ICON.check}${t.am[a] || a}</li>`).join('')}</ul></section>` : ''}
          ${terms ? `<section class="block"><h2 class="h3">${t.terms}</h2><div class="prose">${richText(terms)}</div></section>` : ''}
          <section class="block"><h2 class="h3">${t.location}</h2><p class="loc-line">${ICON.pin}${esc([locText(v, lang), t.bali_indonesia].join(' · '))}</p><p class="muted">${t.location_note}</p></section>
          <p class="muted small">${t.updated}: ${formatDate(v.updated_at, lang)}</p>
        </div>
        <aside class="villa-side">
          <div class="ask">
            <h2 class="h3">${v.is_example ? t.example_ask : t.ask_title}</h2>
            <p class="muted small">${v.is_example ? t.example_flag : t.ask_lead}</p>
            <div class="ask-price"><strong>${esc(pr.main)}</strong>${pr.per ? ` <span>${esc(pr.per)}</span>` : ''}</div>
            ${c.wa ? `<a class="btn btn-accent btn-block" href="${c.wa}" target="_blank" rel="noopener" data-track="wa">${ICON.wa}${v.is_example ? t.example_ask : t.ask_whatsapp}</a>` : ''}
            ${c.tg ? `<a class="btn btn-tg btn-block" href="${c.tg}" target="_blank" rel="noopener">${ICON.tg}Telegram</a>` : ''}
            <div class="ask-alt">
              ${c.email ? `<a class="btn btn-line" href="${c.email}">${ICON.mail}${t.ask_email}</a>` : ''}
            </div>
          </div>
        </aside>
      </div>
    </div></div>
    ${c.wa ? `<div class="mobile-cta"><div><strong>${esc(pr.main)}</strong>${pr.per ? ` <span>${esc(pr.per)}</span>` : ''}</div><span class="mobile-cta-btns">${c.tg ? `<a class="btn btn-tg" href="${c.tg}" target="_blank" rel="noopener" aria-label="Telegram">${ICON.tg}</a>` : ''}<a class="btn btn-accent" href="${c.wa}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}<span class="cta-label">WhatsApp</span></a></span></div>` : ''}
  </article>
  ${similar.length ? `<section class="section"><div class="wrap"><h2 class="h2">${t.similar}</h2><div class="grid cards">${similar.map((s) => card(s, lang)).join('')}</div></div></section>` : ''}`;
}

// ---------- Статьи, FAQ, о нас, контакты ----------
function postCard(a, lang) {
  const t = T[lang];
  return `<article class="post-card"><a href="${articleUrl(a, lang)}">
    <p class="muted small">${formatDate(a.updated_at, lang)}</p>
    <h3>${esc(tr(a, 'title', lang))}</h3>
    <p>${esc(plain(tr(a, 'excerpt', lang) || tr(a, 'body', lang), 180))}</p>
    <span class="link-arrow">${t.read} ${ICON.arrow}</span></a></article>`;
}
function articlesList(ctx) {
  const { lang, articles, crumbsHtml } = ctx; const t = T[lang];
  return `<section class="page-head"><div class="wrap">${crumbsHtml}<h1 class="h1">${t.articles_title}</h1><p class="lead-sm">${t.articles_lead}</p></div></section>
  <section class="sheet"><div class="wrap">${articles.length ? `<div class="grid posts">${articles.map((a) => postCard(a, lang)).join('')}</div>` : `<p class="muted">${t.no_articles}</p>`}</div></section>`;
}
function article(ctx) {
  const { lang, a, crumbsHtml } = ctx; const t = T[lang];
  const sources = String(a.sources || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [name, href] = l.split('|').map((s) => s.trim());
    const u = href || (/^https?:\/\//.test(name) ? name : '');
    return u && /^https?:\/\//.test(u) ? `<li><a href="${esc(u)}" rel="nofollow noopener" target="_blank">${esc(href ? name : u)}</a></li>` : `<li>${esc(name)}</li>`;
  });
  return `<article class="article sheet"><div class="wrap narrow">${crumbsHtml}
    <h1 class="h1">${esc(tr(a, 'title', lang))}</h1>
    <p class="meta">${a.author ? `${t.author}: ${esc(a.author)} · ` : ''}${t.updated}: <time datetime="${esc(a.updated_at.replace(' ', 'T'))}Z">${formatDate(a.updated_at, lang)}</time></p>
    <div class="prose">${richText(tr(a, 'body', lang))}</div>
    ${sources.length ? `<section class="sources"><h2 class="h3">${t.sources}</h2><ol>${sources.join('')}</ol></section>` : ''}
  </div></article>`;
}
function faqList(faqs, lang) {
  return `<div class="faq">${faqs.map((f) => `<details><summary>${esc(pick(f, 'q', lang))}</summary><div class="prose">${richText(pick(f, 'a', lang))}</div></details>`).join('')}</div>`;
}
function faqPage(ctx) {
  const { lang, faqs, crumbsHtml } = ctx; const t = T[lang];
  return `<section class="page-head"><div class="wrap narrow">${crumbsHtml}<h1 class="h1">${t.faq_title}</h1><p class="lead-sm">${t.faq_lead}</p></div></section>
  <section class="sheet"><div class="wrap narrow">${faqs.length ? faqList(faqs, lang) : `<p class="muted">${t.no_faq}</p>`}</div></section>`;
}
function about(ctx) {
  const { lang, settings, crumbsHtml } = ctx; const t = T[lang];
  const text = pick(settings, 'about', lang);
  const c = contactLinks(settings, lang);
  const name = pick(settings, 'founder_name', lang);
  if (!settings.founder_image) {
    return `<section class="page-head"><div class="wrap narrow">${crumbsHtml}<h1 class="h1">${t.about_title}</h1></div></section>
  <section class="sheet"><div class="wrap narrow">${text ? `<div class="prose prose-lg">${richText(text)}</div>` : `<p class="muted">${t.about_empty}</p>`}</div></section>
  ${contactBand(c, t)}`;
  }
  return `<section class="page-head"><div class="wrap">${crumbsHtml}<h1 class="h1">${t.about_title}</h1></div></section>
  <section class="sheet"><div class="wrap about-grid">
    <figure class="founder reveal-img">
      <img src="${img.src(settings.founder_image, 960)}" srcset="${img.srcset(settings.founder_image)}" sizes="(min-width: 900px) 40vw, 100vw" alt="${esc(name ? `${name} - ${t.founder.toLowerCase()}` : t.founder)}" fetchpriority="high">
      <figcaption>${name ? `<strong>${esc(name)}</strong>` : ''}<span>${t.founder}</span></figcaption>
    </figure>
    <div class="about-text">
      ${text ? `<div class="prose prose-lg">${richText(text)}</div>` : ''}
      <h2 class="h3">${t.about_write}</h2>
      <div class="about-actions">
        ${c.wa ? `<a class="btn btn-accent" href="${c.wa}" target="_blank" rel="noopener">${ICON.wa}WhatsApp</a>` : ''}
        ${c.tg ? `<a class="btn btn-tg" href="${c.tg}" target="_blank" rel="noopener">${ICON.tg}@${esc(c.tgHandle)}</a>` : ''}
        ${c.email ? `<a class="btn btn-outline" href="${c.email}">${ICON.mail}${esc(c.emailAddr)}</a>` : ''}
      </div>
      ${officeBlock(settings, t)}
    </div>
  </div></section>`;
}
function contacts(ctx) {
  const { lang, settings, crumbsHtml } = ctx; const t = T[lang];
  const c = contactLinks(settings, lang);
  const item = (href, icon, label, value, ext = true) => `<a class="contact-card" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${icon}<span><strong>${label}</strong><span>${esc(value)}</span></span>${ICON.arrow}</a>`;
  return `<section class="page-head"><div class="wrap narrow">${crumbsHtml}<h1 class="h1">${t.contacts_title}</h1><p class="lead-sm">${t.contacts_lead}</p></div></section>
  <section class="sheet"><div class="wrap narrow contact-list">
    ${c.wa ? item(c.wa, ICON.wa, 'WhatsApp', '+' + c.waNumber) : ''}
    ${c.tg ? item(c.tg, ICON.tg, 'Telegram', '@' + c.tgHandle) : ''}
    ${c.email ? item(c.email, ICON.mail, 'Email', c.emailAddr, false) : ''}
    ${settings.office_address ? item(mapUrl(settings.office_address), ICON.pin, t.office, settings.office_address) : ''}
  </div></section>`;
}
function notFound(ctx) {
  const t = T[ctx.lang];
  return `<section class="page-head nf"><div class="wrap narrow"><p class="kicker">404</p><h1 class="h1">${t.nf_title}</h1><p class="lead-sm">${t.nf_text}</p>
    <p class="nf-actions"><a class="btn btn-dark" href="${PATHS[ctx.lang].home}">${t.to_home}</a><a class="btn btn-text" href="${PATHS[ctx.lang].sale}">${t.nav_sale}</a><a class="btn btn-text" href="${PATHS[ctx.lang].rent}">${t.nav_rent}</a></p></div></section>`;
}

module.exports = { areasPage, layout, home, catalog, villa, articlesList, article, faqPage, about, contacts, notFound, crumbs, villaUrl, articleUrl, tr, priceText, locText, photoAlt, contactLinks };
