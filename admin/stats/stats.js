// Owner-only statistics. The page holds no data: it shows our Worker (_stats/worker.js) the GitHub sign-in
// the CMS keeps in this browser, and the Worker answers only people who can edit the site.
(function () {
  'use strict';
  var API = 'https://api.gobalilocal.com/stats', TZ = 'Asia/Makassar';
  var $ = function (id) { return document.getElementById(id); };
  var state = { days: 7, day: null, from: '', to: '', rows: [] }, run = 0, detailRun = 0;

  function token() { try { return (JSON.parse(localStorage.getItem('sveltia-cms.user')) || {}).token || ''; } catch (e) { return ''; } }
  function showLogin(text) { run++; detailRun++; $('board').hidden = true; $('login').hidden = false; say(text || ''); }
  function say(text) { $('msg').textContent = text; $('msg').hidden = !text; }
  function ask(from, to) {
    return fetch(API + '?from=' + from + '&to=' + to, { headers: { Authorization: 'Bearer ' + token() } }).then(function (r) {
      if (r.ok) return r.json();
      var e = new Error('HTTP ' + r.status); e.login = r.status === 401; throw e;
    });
  }
  function failed(e) {
    if (e.login) return showLogin('Вход в админку устарел или у этого GitHub нет доступа к сайту. Войдите заново.');
    say('Статистика сейчас не отвечает. Обновите страницу через минуту.');
  }

  /* ---------- dates: Bali time, as YYYY-MM-DD ---------- */
  function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function shift(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function human(iso, opt) { return new Intl.DateTimeFormat('ru', Object.assign({ timeZone: 'UTC', day: 'numeric', month: 'long' }, opt)).format(new Date(iso + 'T00:00:00Z')); }
  function num(n) { return Math.round(n).toLocaleString('ru'); }

  /* ---------- DOM helpers: text goes in as text, never as HTML ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(tag, attrs) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }

  /* ---------- load ---------- */
  function load() {
    var mine = ++run; detailRun++;
    state.to = today(); state.from = shift(state.to, 1 - state.days); state.day = null;
    document.querySelectorAll('.periods button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.days === state.days)); });
    $('login').hidden = true; $('board').hidden = false; $('board').classList.add('busy'); say('');
    ask(state.from, state.to).then(function (res) {
      if (mine !== run) return;
      localStorage.setItem('noCount', '1');           // this browser belongs to the owner: assets/count.js skips it
      var by = {};
      state.rows = [];
      for (var d = state.from; d <= state.to; d = shift(d, 1)) state.rows.push(by[d] = { day: d, people: 0, visits: 0, wa: 0, tg: 0 });
      res.days.forEach(function (r) { if (by[r.day]) Object.assign(by[r.day], r); });
      // days before the counter started are unknown, not zero
      if (res.since) state.rows = state.rows.filter(function (r) { return r.day >= res.since; });
      else state.rows = state.rows.slice(-1);
      $('since').textContent = res.since ? 'Счётчик работает с ' + human(res.since) + '. ' : 'Счётчик запущен, первых посетителей ещё не было. ';
      tiles([['Люди', res.total.people], ['Визиты', res.total.visits], ['Нажали WhatsApp', res.total.wa], ['Нажали Telegram', res.total.tg]]);
      draw(); table();
      $('board').classList.remove('busy');
      show(res);
    }).catch(function (e) { if (mine === run) { $('board').classList.remove('busy'); failed(e); } });
  }
  function draw() {
    $('charts').hidden = state.rows.length < 2;
    if (state.rows.length < 2) return;
    chart($('c-people'), [{ key: 'people', cls: 'b-people' }]);
    chart($('c-clicks'), [{ key: 'wa', cls: 'b-wa' }, { key: 'tg', cls: 'b-tg' }]);
  }

  function tiles(list) {
    $('tiles').replaceChildren.apply($('tiles'), list.map(function (t) {
      var d = el('div'); d.append(el('dt', '', t[0]), el('dd', '', num(t[1]))); return d;
    }));
  }

  /* ---------- column chart, one column (or stack) per day ---------- */
  function niceMax(v) {
    if (v <= 4) return 4;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    return [1, 2, 4, 6, 8, 10].map(function (m) { return m * p; }).find(function (m) { return m >= v && m % 2 === 0; }) || 10 * p;
  }
  function chart(box, series) {
    var W = Math.max(260, box.clientWidth), H = 170, L = 30, B = 22, T = 8, rows = state.rows;
    var top = niceMax(Math.max.apply(null, rows.map(function (r) { return series.reduce(function (s, x) { return s + r[x.key]; }, 0); })));
    var step = (W - L) / rows.length, bw = Math.max(2, Math.min(28, step - 2)), h = H - B - T;
    var root = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'group', 'aria-label': 'По дням, те же числа есть в таблице ниже' });
    [0, top / 2, top].forEach(function (v) {
      var y = T + h - v / top * h;
      root.append(svg('line', { x1: L, x2: W, y1: y, y2: y, 'class': 'axis' }));
      var t = svg('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }); t.textContent = num(v); root.append(t);
    });
    var every = Math.ceil(rows.length / Math.max(2, Math.floor((W - L) / 62)));
    rows.forEach(function (r, i) {
      var g = svg('g', { 'class': 'day', tabindex: 0, role: 'button', 'data-date': r.day, 'aria-label': tipText(r).replace(/\n/g, ', ') });
      g.append(svg('rect', { 'class': 'hit', x: L + i * step, y: T, width: step, height: h }));
      var base = T + h, x = L + i * step + (step - bw) / 2;
      var live = series.filter(function (s) { return r[s.key] > 0; });
      live.forEach(function (s, n) {
        var last = n === live.length - 1, hh = Math.max(2, r[s.key] / top * h - (last ? 0 : 2)), rad = last ? Math.min(4, bw / 2, hh) : 0;
        g.append(svg('path', { 'class': s.cls, d: 'M' + x + ' ' + base + 'v' + (rad - hh) + 'q0 ' + -rad + ' ' + rad + ' ' + -rad + 'h' + (bw - 2 * rad) + 'q' + rad + ' 0 ' + rad + ' ' + rad + 'v' + (hh - rad) + 'z' }));
        base -= hh + 2;
      });
      if ((rows.length - 1 - i) % every === 0) {
        var end = i === rows.length - 1 && step < 40;
        var t = svg('text', { x: end ? W : L + i * step + step / 2, y: H - 5, 'text-anchor': end ? 'end' : 'middle' });
        t.textContent = human(r.day, { month: 'short' }).replace('.', ''); root.append(t);
      }
      g.addEventListener('click', function () { pick(r.day); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r.day); } });
      g.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') tip(r, e.clientX, e.clientY); });
      g.addEventListener('focus', function () { if (g.matches(':focus-visible')) { var b = g.getBoundingClientRect(); tip(r, b.left + b.width / 2, b.top); } });
      g.addEventListener('pointerleave', hideTip); g.addEventListener('blur', hideTip);
      root.append(g);
    });
    box.replaceChildren(root);
  }
  function tipText(r) { return human(r.day, { weekday: 'short' }) + '\nЛюди: ' + num(r.people) + '\nВизиты: ' + num(r.visits) + '\nWhatsApp: ' + num(r.wa) + '\nTelegram: ' + num(r.tg); }
  function tip(r, x, y) {
    var t = $('tip'); t.textContent = tipText(r); t.hidden = false;
    var w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px';
    t.style.top = Math.max(8, y - h - 10) + 'px';
  }
  function hideTip() { $('tip').hidden = true; }

  function table() {
    var body = $('days').tBodies[0]; body.replaceChildren();
    state.rows.slice().reverse().forEach(function (r) {
      var tr = el('tr'); tr.dataset.date = r.day;
      var th = el('th'); th.scope = 'row'; th.append(el('button', '', human(r.day, { weekday: 'short', month: 'short' }).replace('.', ''))); th.firstChild.type = 'button';
      tr.append(th);
      [r.people, r.visits, r.wa, r.tg].forEach(function (v) { tr.append(el('td', '', num(v))); });
      tr.addEventListener('click', function () { pick(r.day); });
      body.append(tr);
    });
  }

  /* ---------- sources and pages for the period or one day ---------- */
  function pick(date) {
    state.day = state.day === date ? null : date;
    var mine = ++detailRun;
    mark(); $('details').classList.add('busy');
    ask(state.day || state.from, state.day || state.to).then(function (res) { if (mine === detailRun) show(res); })
      .catch(function (e) { if (mine === detailRun) { $('details').classList.remove('busy'); failed(e); } });
  }
  function mark() {
    document.querySelectorAll('[data-date]').forEach(function (e) { e.classList.toggle('on', e.dataset.date === state.day); });
    $('scope').textContent = state.day ? human(state.day) : state.days === 1 ? 'Сегодня' : 'За ' + state.days + ' дней';
    $('all').hidden = !state.day;
  }
  function show(res) {
    mark();
    bars($('sources'), res.sources.map(function (r) { return { name: r.name || 'Прямой заход: адрес, закладка или чат', people: r.people, wrote: r.wrote }; }));
    bars($('pages'), res.pages.map(function (r) { return { name: r.name, path: r.name, people: r.people, wrote: r.wrote }; }));
    $('details').classList.remove('busy');
  }
  function bars(list, items) {
    list.replaceChildren();
    if (!items.length) return list.append(el('li', 'hint', 'Пока никого.'));
    var max = items[0].people || 1;
    items.forEach(function (it) {
      var li = el('li'), row = el('div', 'row'), name = el('span', 'name');
      if (it.path) {
        var a = el('a', '', it.path); a.href = location.origin + '/' + it.path.replace(/^\/+/, ''); a.target = '_blank'; a.rel = 'noopener'; name.append(a);
        title(it.path).then(function (t) { if (t) { a.textContent = t; name.append(el('span', 'sub', it.path)); } });
      } else name.textContent = it.name;
      var val = el('span', 'val'); val.append(el('b', '', num(it.people)));
      if (it.wrote) val.append(el('span', 'sub', 'нажали: ' + num(it.wrote)));
      row.append(name, val);
      var bar = svg('svg', { viewBox: '0 0 100 6', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      bar.append(svg('rect', { width: Math.max(1, it.people / max * 100), height: 6 }));
      li.append(row, bar); list.append(li);
    });
  }
  // Page names come from the pages themselves, so new pages need no edits here
  var titles = {};
  function title(path) {
    if (!titles[path]) titles[path] = fetch('/' + path.replace(/^\/+/, ''), { credentials: 'omit' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      return t ? new DOMParser().parseFromString(t, 'text/html').title.replace(/\s+[|—]\s+BaliLocal$/, '').trim() : '';
    }).catch(function () { return ''; });
    return titles[path];
  }

  /* ---------- start ---------- */
  $('all').addEventListener('click', function () { pick(state.day); });
  document.querySelectorAll('.periods button').forEach(function (b) { b.addEventListener('click', function () { state.days = +b.dataset.days; load(); }); });
  var timer;
  addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(function () { if (!$('board').hidden) { draw(); mark(); } }, 150); });
  if (token()) load(); else $('login').hidden = false;
})();
