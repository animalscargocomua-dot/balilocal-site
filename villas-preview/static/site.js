(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  // То, что уже на экране при загрузке, показываем сразу
  document.querySelectorAll('.reveal, .reveal-img, .cards .card, .rail .card').forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add('is-in');
  });
  root.classList.add('js');

  // ---------- Шапка: прозрачная над фото, прячется при прокрутке вниз, возвращается при прокрутке вверх
  var header = document.querySelector('.site-header');
  var hasHero = document.body.classList.contains('has-hero');
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header && !header.classList.contains('menu-open')) {
      var threshold = hasHero ? window.innerHeight * 0.6 : 10;
      header.classList.toggle('is-solid', y > threshold || !hasHero);
      header.classList.toggle('is-hidden', y > lastY && y > 200);
    }
    lastY = y;
    parallax();
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  // ---------- Мобильное меню
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('main-nav');
  if (btn && nav) {
    var setMenu = function (open) {
      btn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      header.classList.toggle('menu-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) { header.classList.remove('is-hidden'); var f = nav.querySelector('a'); if (f) setTimeout(function () { f.focus(); }, 50); }
    };
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); } });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  // ---------- Выбор языка: закрывать по клику мимо и по Escape
  var lm = document.querySelector('.lang-menu');
  if (lm) {
    document.addEventListener('click', function (e) { if (lm.open && !lm.contains(e.target)) lm.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lm.open) { lm.open = false; lm.querySelector('summary').focus(); } });
  }

  // ---------- Первый экран: смена кадров
  var hero = document.querySelector('[data-hero]');
  if (hero) {
    var slides = hero.querySelectorAll('.hero-slide');
    var dots = hero.querySelectorAll('.hero-dots i');
    if (slides.length > 1 && !reduce) {
      var cur = 0;
      setInterval(function () {
        if (document.hidden) return;
        slides[cur].classList.remove('is-active'); if (dots[cur]) dots[cur].classList.remove('is-active');
        cur = (cur + 1) % slides.length;
        slides[cur].classList.add('is-active');
        if (dots[cur]) { void dots[cur].offsetWidth; dots[cur].classList.add('is-active'); }
      }, 7000);
    }
  }

  // ---------- Появление блоков; карточки идут лёгкой волной
  var items = document.querySelectorAll('.reveal, .reveal-img, .cards .card, .rail .card');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        if (el.classList.contains('card')) el.style.transitionDelay = (n++ * 0.08) + 's';
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    items.forEach(function (el) { if (!el.classList.contains('is-in')) io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('is-in'); });

  // ---------- Мягкий параллакс больших фото
  var px = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  function parallax() {
    for (var i = 0; i < px.length; i++) {
      var box = px[i].parentElement.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) continue;
      var p = (box.top + box.height / 2 - window.innerHeight / 2) / window.innerHeight;
      px[i].style.transform = 'translate3d(0,' + (p * -8).toFixed(2) + '%,0)';
    }
  }
  onScroll();

  // ---------- Лента карточек: перетаскивание мышью и стрелки на клавиатуре
  document.querySelectorAll('[data-rail]').forEach(function (rail) {
    var down = false, moved = false, sx = 0, sl = 0;
    rail.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; rail.classList.add('is-drag'); } rail.scrollLeft = sl - dx; });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; setTimeout(function () { rail.classList.remove('is-drag'); }, 0); });
    rail.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
  });

  // ---------- Фильтры каталога
  var form = document.getElementById('filters');
  // Статичная копия сайта (без сервера): фильтруем и сортируем карточки прямо на странице
  if (form && root.dataset.static === '1') {
    var sform = form;
    var grid = document.querySelector('.cards');
    var countEl = document.querySelector('.count');
    var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll('.card')) : [];
    var sortSel = document.querySelector('[data-autosubmit][form="filters"]');
    var noneMsg = document.createElement('p'); noneMsg.className = 'empty'; noneMsg.hidden = true;
    noneMsg.textContent = root.lang === 'en' ? 'Nothing matches these filters.' : 'По этим условиям ничего не нашлось.';
    if (grid) grid.parentNode.insertBefore(noneMsg, grid.nextSibling);
    var num = function (v) { return v === '' || v == null ? null : Number(v); };
    var apply = function (e) {
      if (e) e.preventDefault();
      var f = new FormData(sform); var g = function (k) { return f.get(k) || ''; };
      var shown = cards.filter(function (c) {
        var d = c.dataset, p = num(d.price);
        if (g('area') && d.area !== g('area')) return false;
        if (g('type') && d.type !== g('type')) return false;
        if (g('pmin') && (p === null || p < Number(g('pmin')))) return false;
        if (g('pmax') && (p === null || p > Number(g('pmax')))) return false;
        if (g('beds') && !(num(d.beds) >= Number(g('beds')))) return false;
        if (g('bld') && !(num(d.bld) >= Number(g('bld')))) return false;
        if (g('land') && !(num(d.land) >= Number(g('land')))) return false;
        if (g('pool') && d.pool !== '1') return false;
        if (g('avail') && d.avail !== '1') return false;
        if (g('own') && d.own !== g('own')) return false;
        if (g('period') && d.period !== g('period')) return false;
        if (g('term') && d.term !== '' && Number(d.term) > Number(g('term'))) return false;
        return true;
      });
      var by = sortSel ? sortSel.value : 'new';
      shown.sort(function (a, b) {
        var pa = num(a.dataset.price), pb = num(b.dataset.price);
        if (by === 'price_asc') return (pa === null) - (pb === null) || pa - pb;
        if (by === 'price_desc') return (pa === null) - (pb === null) || pb - pa;
        if (by === 'area') return (num(b.dataset.bld) || 0) - (num(a.dataset.bld) || 0);
        return (b.dataset.date || '').localeCompare(a.dataset.date || '');
      });
      cards.forEach(function (c) { c.hidden = true; });
      shown.forEach(function (c) { c.hidden = false; grid.appendChild(c); c.classList.add('is-in'); });
      noneMsg.hidden = shown.length > 0;
      if (countEl) countEl.textContent = root.lang === 'en' ? shown.length + (shown.length === 1 ? ' property' : ' properties') : shown.length + ' ' + (shown.length % 10 === 1 && shown.length % 100 !== 11 ? 'объект' : (shown.length % 10 >= 2 && shown.length % 10 <= 4 && (shown.length % 100 < 10 || shown.length % 100 >= 20) ? 'объекта' : 'объектов'));
    };
    // параметры из адреса (например, ссылка «Виллы в районе»)
    new URLSearchParams(location.search).forEach(function (v, k) {
      var el = sform.elements[k] || (k === 'sort' ? sortSel : null);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = v === '1'; else el.value = v;
    });
    if (location.search) apply();
    sform.addEventListener('submit', apply);
    sform.querySelectorAll('select, input').forEach(function (el) { el.addEventListener('change', apply); });
    if (sortSel) sortSel.addEventListener('change', apply);
    var reset = sform.querySelector('.btn-text'); if (reset) reset.addEventListener('click', function (e) { e.preventDefault(); sform.reset(); apply(); });
    form = null;
  }
  if (form) {
    form.querySelectorAll('select, input[type=checkbox]').forEach(function (el) {
      el.addEventListener('change', function () { form.requestSubmit ? form.requestSubmit() : form.submit(); });
    });
    form.addEventListener('submit', function () {
      form.querySelectorAll('input, select').forEach(function (el) { if (!el.value || (el.type === 'checkbox' && !el.checked)) el.disabled = true; });
      var sort = document.querySelector('[data-autosubmit][form="filters"]');
      if (sort && (!sort.value || sort.value === 'new')) sort.disabled = true;
    });
  }
  if (form) document.querySelectorAll('[data-autosubmit][form="filters"]').forEach(function (el) {
    el.addEventListener('change', function () { form.requestSubmit ? form.requestSubmit() : form.submit(); });
  });

  // ---------- Галерея объекта и полноэкранный просмотр
  var dlg = document.querySelector('.lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var stage = dlg.querySelector('.lb-stage');
    var sl2 = dlg.querySelectorAll('.lb-slide');
    var counter = dlg.querySelector('.lb-count');
    var current = 0;
    var load = function (i) { var im = sl2[i] && sl2[i].querySelector('img'); if (im && !im.src) im.src = im.dataset.src; };
    var go = function (i, smooth) {
      current = Math.max(0, Math.min(sl2.length - 1, i));
      load(current); load(current + 1); load(current - 1);
      stage.scrollTo({ left: current * stage.clientWidth, behavior: smooth && !reduce ? 'smooth' : 'auto' });
      counter.textContent = (current + 1) + ' / ' + sl2.length;
    };
    document.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () { dlg.showModal(); go(Number(b.dataset.open), false); });
    });
    dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('.lb-prev').addEventListener('click', function () { go(current - 1, true); });
    dlg.querySelector('.lb-next').addEventListener('click', function () { go(current + 1, true); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(current + 1, true);
      if (e.key === 'ArrowLeft') go(current - 1, true);
    });
    var t;
    stage.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () { var i = Math.round(stage.scrollLeft / stage.clientWidth); if (i !== current) { current = i; load(i); load(i + 1); counter.textContent = (i + 1) + ' / ' + sl2.length; } }, 80);
    }, { passive: true });
  }
})();
