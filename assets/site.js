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
