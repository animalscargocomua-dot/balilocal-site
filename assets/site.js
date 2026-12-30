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
  var T = { ru: ['Эта страница есть на русском', 'Открыть'], uk: ['Ця сторінка є українською', 'Відкрити'], id: ['Halaman ini tersedia dalam Bahasa Indonesia', 'Buka'], en: ['This page is available in English', 'Open'], tr: ['Bu sayfanın Türkçesi var', 'Aç'], zh: ['本页有中文版', '打开'] }[want];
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

// Analytics: clicks on the riding school's Google reviews link -> GA4 "school_reviews_click", Clarity, Yandex goal
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-out="school_reviews"]');
    if (!a) return;
    var ev = { page_path: location.pathname, page_lang: document.documentElement.lang, transport_type: 'beacon' };
    if (window.gtag) window.gtag('event', 'school_reviews_click', ev);
    if (window.clarity) window.clarity('event', 'school_reviews_click');
    if (window.ym && window.ymId) window.ym(window.ymId, 'reachGoal', 'school_reviews_click', ev);
  }, true);
})();

// Analytics: clicks on our own Google Maps listing / review link -> GA4 "gbp_click" / "gbp_review_click"
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-out="gbp"], a[data-out="gbp_review"]');
    if (!a) return;
    var name = a.getAttribute('data-out') === 'gbp' ? 'gbp_click' : 'gbp_review_click';
    var ev = { page_path: location.pathname, page_lang: document.documentElement.lang, transport_type: 'beacon' };
    if (window.gtag) window.gtag('event', name, ev);
    if (window.clarity) window.clarity('event', name);
  }, true);
})();

// Remember a language the visitor picked by hand, so auto-language never overrides it
(function () {
  document.querySelectorAll('.lang a[hreflang]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('lang', a.getAttribute('hreflang')); localStorage.setItem('langHint', 'no'); } catch (e) {} });
  });
})();

/* helicopter following the cursor (desktop only), same as /helicopter/ */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ---------- вертолёт за курсором (только компьютер) ---------- */
  var fine = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px)").matches;
  if (fine && !reduce) {
    var heli = document.createElement("div");
    heli.className = "heli"; heli.setAttribute("aria-hidden", "true");
    heli.innerHTML =
      '<div class="heli-shadow"></div><div class="heli-body"><svg viewBox="-60 -60 120 120" width="110" height="110">' +
      '<defs><radialGradient id="hg" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#ff5a5f"/><stop offset="1" stop-color="#a10f1a"/></radialGradient>' +
      '<linearGradient id="hc" x1="0" x2="1"><stop offset="0" stop-color="#cfe9ff"/><stop offset="1" stop-color="#5aa9e6"/></linearGradient></defs>' +
      /* хвостовая балка, стабилизатор, хвостовой винт */
      '<path d="M-10 -3 L-46 -1.2 L-46 1.2 L-10 3 Z" fill="#a10f1a"/><path d="M-44 -1 L-50 -8 L-47 -8 L-40 -1 Z M-44 1 L-50 8 L-47 8 L-40 1 Z" fill="#7d0b14"/>' +
      '<g class="tail-rotor"><rect x="-50.5" y="-9" width="2.2" height="18" rx="1.1" fill="#1b2430" opacity=".8"/></g>' +
      /* лыжи */
      '<rect x="-16" y="-15.5" width="36" height="2.4" rx="1.2" fill="#2c3a48"/><rect x="-16" y="13.1" width="36" height="2.4" rx="1.2" fill="#2c3a48"/>' +
      '<rect x="-9" y="-14" width="1.6" height="5" fill="#2c3a48"/><rect x="9" y="-14" width="1.6" height="5" fill="#2c3a48"/><rect x="-9" y="9" width="1.6" height="5" fill="#2c3a48"/><rect x="9" y="9" width="1.6" height="5" fill="#2c3a48"/>' +
      /* фюзеляж и остекление */
      '<path d="M-14 0 C-14 -9 -4 -11.5 6 -11.5 C17 -11.5 25 -6 25 0 C25 6 17 11.5 6 11.5 C-4 11.5 -14 9 -14 0 Z" fill="url(#hg)"/>' +
      '<path d="M10 -9.5 C19 -8.5 24.5 -4.5 24.5 0 C24.5 4.5 19 8.5 10 9.5 C12.5 4 12.5 -4 10 -9.5 Z" fill="url(#hc)"/>' +
      '<path d="M-2 -6 C4 -8 8 -8 9 -7" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      /* несущий винт: размытый диск и две лопасти */
      '<g class="rotor"><circle cx="0" cy="0" r="46" fill="#1b2430" opacity=".07"/><circle cx="0" cy="0" r="46" fill="none" stroke="#1b2430" stroke-opacity=".12"/>' +
      '<path d="M-47 -1.3 L47 -1.3 L47 1.3 L-47 1.3 Z" fill="#1b2430" opacity=".85"/><path d="M-1.3 -47 L1.3 -47 L1.3 47 L-1.3 47 Z" fill="#1b2430" opacity=".25"/></g>' +
      '<circle cx="0" cy="0" r="3.4" fill="#1b2430"/></svg></div>';
    document.body.appendChild(heli);
    var body = heli.querySelector(".heli-body"), shadow = heli.querySelector(".heli-shadow");
    var mx = innerWidth / 2, my = innerHeight / 2, x = mx, y = my, vx = 0, vy = 0;
    var ang = 0, bank = 0, pitch = 0, seen = false, tt = 0;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX - 30; my = e.clientY - 85;            // держится чуть позади и выше курсора
      if (!seen) { seen = true; x = mx; y = my; heli.classList.add("on"); }
    }, { passive: true });
    document.addEventListener("mouseleave", function () { heli.classList.remove("on"); });
    document.addEventListener("mouseenter", function () { if (seen) heli.classList.add("on"); });
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(48, now - last) / 16.67; last = now; tt += dt;
      /* пружина с затуханием: инерция и задержка */
      vx += (mx - x) * 0.012 * dt; vy += (my - y) * 0.012 * dt;
      vx *= Math.pow(0.88, dt); vy *= Math.pow(0.88, dt);
      x += vx * dt; y += vy * dt;
      var sp = Math.sqrt(vx * vx + vy * vy);
      if (sp > 0.6) {                                        // разворот носом по курсу
        var target = Math.atan2(vy, vx) * 180 / Math.PI;
        var diff = ((target - ang + 540) % 360) - 180;
        ang += diff * Math.min(1, 0.08 * dt);
        bank += ((Math.max(-1, Math.min(1, diff / 60)) * 28) - bank) * 0.1 * dt;   // крен в поворот
      } else { bank += (0 - bank) * 0.06 * dt; }
      pitch += (Math.min(sp, 14) * 1.6 - pitch) * 0.1 * dt;  // наклон носом вниз при разгоне
      var bob = Math.sin(tt * 0.05) * 2.2;                   // зависание
      heli.style.transform = "translate3d(" + x.toFixed(1) + "px," + (y + bob).toFixed(1) + "px,0)";
      body.style.transform = "rotate(" + ang.toFixed(1) + "deg) rotateX(" + bank.toFixed(1) + "deg) rotateY(" + (-pitch).toFixed(1) + "deg)";
      shadow.style.transform = "translate(" + (14 + sp).toFixed(1) + "px," + (22 + sp).toFixed(1) + "px) rotate(" + ang.toFixed(1) + "deg) scale(" + (1 - Math.min(sp, 14) * 0.01).toFixed(3) + ")";
      requestAnimationFrame(loop);
    })(last);
  }
})();

// Phone bar: while a card with its own WhatsApp (a[data-own]) is on screen, the bar drops Telegram and opens that WhatsApp
(function () {
  var bar = document.querySelector('.mbar'), cards = [].slice.call(document.querySelectorAll('a[data-own]'));
  var wa = bar && bar.querySelector('.wa'), tg = bar && bar.querySelector('.tg');
  if (!wa || !tg || !cards.length) return;
  var href = wa.getAttribute('href'), plan = wa.getAttribute('data-plan'), queued = false;
  function update() {
    queued = false;
    var best = null, most = 80;
    cards.forEach(function (c) {
      var r = c.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (seen > most) { most = seen; best = c }
    });
    tg.style.display = best ? 'none' : '';
    wa.style.gridColumn = best ? '1 / -1' : '';
    wa.setAttribute('href', best ? best.getAttribute('data-wa') || best.getAttribute('href') : href);
    wa.setAttribute('data-plan', best ? best.getAttribute('data-own') : plan);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update) } }
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); update();
})();
