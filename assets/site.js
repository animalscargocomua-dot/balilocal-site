// BaliLocal: menu, sticky header state, reveal on scroll. No dependencies.
(() => {
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const hdr = d.querySelector('.hdr'), btn = d.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    hdr.classList.toggle('open', open);
    d.body.style.overflow = open ? 'hidden' : '';
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && hdr.classList.contains('open')) btn.click() });
  const onScroll = () => hdr.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const els = d.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(el => el.classList.add('in')); return }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  els.forEach(el => io.observe(el));
})();

// Live USD rate: prices are built with a daily rate, then refreshed in the browser
(function () {
  var els = document.querySelectorAll('[data-idr]');
  if (!els.length || !window.fetch) return;
  function apply(rate) {
    if (!(rate > 1000)) return;
    els.forEach(function (el) { el.textContent = '≈ $' + Math.round(+el.getAttribute('data-idr') / rate); });
  }
  try {
    var c = JSON.parse(localStorage.getItem('idrRate') || 'null');
    if (c && Date.now() - c.t < 6 * 3600e3) return apply(c.r);
  } catch (e) {}
  fetch('https://open.er-api.com/v6/latest/USD').then(function (r) { return r.json(); })
    .then(function (d) { return d && d.rates && d.rates.IDR; })
    .catch(function () { return null; })
    .then(function (rate) {
      if (rate) return rate;
      return fetch('https://api.frankfurter.app/latest?from=USD&to=IDR').then(function (r) { return r.json(); })
        .then(function (d) { return d && d.rates && d.rates.IDR; }).catch(function () { return null; });
    })
    .then(function (rate) {
      if (!rate) return;
      try { localStorage.setItem('idrRate', JSON.stringify({ r: rate, t: Date.now() })); } catch (e) {}
      apply(rate);
    });
})();

// Mobile chat bar: show after the first screen
(function () {
  var bar = document.querySelector('.mbar');
  if (!bar) return;
  function upd() {
    var on = window.scrollY > window.innerHeight * 0.6;
    bar.classList.toggle('show', on);
    bar.setAttribute('aria-hidden', on ? 'false' : 'true');
    bar.querySelectorAll('a').forEach(function (a) { on ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1'); });
  }
  window.addEventListener('scroll', upd, { passive: true }); upd();
})();

// Language hint: if the browser language has its own version of this page, offer it once (no automatic redirect)
(function () {
  try { if (localStorage.getItem('langHint') === 'no' || localStorage.getItem('lang')) return; } catch (e) {}
  var cur = document.documentElement.lang;
  var want = ((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
  if (want === 'ua') want = 'uk';
  if (!want || want === cur) return;
  var link = document.querySelector('link[rel="alternate"][hreflang="' + want + '"]');
  if (!link) return;
  var T = { ru: ['Эта страница есть на русском', 'Открыть'], uk: ['Ця сторінка є українською', 'Відкрити'], id: ['Halaman ini tersedia dalam Bahasa Indonesia', 'Buka'], en: ['This page is available in English', 'Open'] }[want];
  if (!T) return;
  var bar = document.createElement('div');
  bar.className = 'langhint'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', T[0]);
  var p = document.createElement('span'); p.textContent = T[0];
  var a = document.createElement('a'); a.className = 'link'; a.href = new URL(link.href).pathname; a.textContent = T[1]; a.lang = want;
  var x = document.createElement('button'); x.type = 'button'; x.className = 'langhint-x'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
  x.addEventListener('click', function () { bar.remove(); try { localStorage.setItem('langHint', 'no'); } catch (e) {} });
  var w = document.createElement('div'); w.className = 'wrap'; w.appendChild(p); w.appendChild(a); w.appendChild(x); bar.appendChild(w);
  var hdr = document.querySelector('.hdr');
  document.body.insertBefore(bar, hdr || document.body.firstChild);
})();

// Analytics: WhatsApp / Telegram clicks -> GA4 event "contact_click" via the Google tag, Clarity tag, Yandex goal
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-contact]');
    if (!a) return;
    var place = a.closest('.mbar') ? 'mobile_bar' : a.closest('.nav') ? 'menu' : a.closest('.side-cta') ? 'article' : a.closest('.price, .plan, .card') ? 'price_card' : 'page';
    var ev = { contact_channel: a.getAttribute('data-contact'), contact_plan: a.getAttribute('data-plan') || 'x', contact_place: place, page_lang: document.documentElement.lang, transport_type: 'beacon' };
    if (window.gtag) window.gtag('event', 'contact_click', ev);
    if (window.clarity) window.clarity('event', 'contact_' + ev.contact_channel);
    if (window.ym && window.ymId) window.ym(window.ymId, 'reachGoal', 'contact_click', ev);
  }, true);
})();

// Remember a language the visitor picked by hand, so auto-language never overrides it
(function () {
  document.querySelectorAll('.lang a[hreflang]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('lang', a.getAttribute('hreflang')); localStorage.setItem('langHint', 'no'); } catch (e) {} });
  });
})();
