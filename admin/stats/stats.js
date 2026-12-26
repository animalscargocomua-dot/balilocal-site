// Owner-only statistics. The page holds no data: it shows our Worker (_stats/worker.js) the GitHub sign-in
// the CMS keeps in this browser, and the Worker answers only people who can edit the site.
(function () {
  'use strict';
  var API = 'https://api.gobalilocal.com', TZ = 'Asia/Makassar';
  var $ = function (id) { return document.getElementById(id); };
  var state = { day: null, from: '', to: '', rows: [], uid: '' }, run = 0, detailRun = 0, listRun = 0;

  function token() { try { return (JSON.parse(localStorage.getItem('sveltia-cms.user')) || {}).token || ''; } catch (e) { return ''; } }
  function showLogin(text) { run++; detailRun++; listRun++; $('board').hidden = true; $('login').hidden = false; say(text || ''); }
  function say(text) { $('msg').textContent = text; $('msg').hidden = !text; }
  function ask(from, to, rest) {
    return fetch(API + (rest || '/stats?') + 'from=' + from + '&to=' + to, { headers: { Authorization: 'Bearer ' + token() } }).then(function (r) {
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
  function preset(b) { var to = shift(today(), -(b.dataset.back || 0)); return [shift(to, 1 - b.dataset.days), to]; }
  function load() {
    var mine = ++run; detailRun++;
    state.day = null; state.uid = '';
    document.querySelectorAll('.periods button').forEach(function (b) { var p = preset(b); b.setAttribute('aria-pressed', String(p[0] === state.from && p[1] === state.to)); });
    $('from').value = state.from; $('to').value = state.to; $('from').max = $('to').max = today();
    $('login').hidden = true; $('board').hidden = false; $('board').classList.add('busy'); say('');
    ask(state.from, state.to).then(function (res) {
      if (mine !== run) return;
      localStorage.setItem('noCount', '1');           // this browser belongs to the owner: assets/count.js skips it
      var by = {};
      state.rows = [];
      // days before the counter started are unknown, not zero
      for (var d = res.since && res.since > state.from ? res.since : state.from; d <= state.to; d = shift(d, 1)) state.rows.push(by[d] = { day: d, people: 0, visits: 0, wa: 0, tg: 0 });
      res.days.forEach(function (r) { if (by[r.day]) Object.assign(by[r.day], r); });
      if (!res.since) state.rows = state.rows.slice(-1);
      $('since').textContent = res.since ? 'Счётчик работает с ' + human(res.since) + (res.detail ? ', нажатия на все ссылки, страны и устройства с ' + human(res.detail) : '') + '. ' : 'Счётчик запущен, первых посетителей ещё не было. ';
      tiles([['Люди', res.total.people], ['Визиты', res.total.visits], ['Нажали WhatsApp', res.total.wa], ['Нажали Telegram', res.total.tg], ['Отзывы школы', res.total.rev]]);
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
    state.uid = ''; mark(); $('details').classList.add('busy');
    ask(state.day || state.from, state.day || state.to).then(function (res) { if (mine === detailRun) show(res); })
      .catch(function (e) { if (mine === detailRun) { $('details').classList.remove('busy'); failed(e); } });
  }
  function mark() {
    document.querySelectorAll('[data-date]').forEach(function (e) { e.classList.toggle('on', e.dataset.date === state.day); });
    $('scope').textContent = state.day ? human(state.day) : period();
    $('all').hidden = !state.day;
  }
  function period() {
    if (state.from !== state.to) return human(state.from) + ' – ' + human(state.to);
    return state.to === today() ? 'Сегодня' : human(state.to);
  }
  function show(res) {
    mark(); visits(0);
    bars($('sources'), res.sources.map(function (r) { return { name: r.name || 'Прямой заход: адрес, закладка или чат', people: r.people, wrote: r.wrote }; }));
    bars($('pages'), res.pages.map(function (r) { return { name: r.name, path: r.name, people: r.people, wrote: r.wrote }; }));
    bars($('clicks'), res.clicks.map(function (r) { return { name: r.label ? '«' + r.label + '»' : NAMES[r.kind] || 'Кнопка', sub: goal(r), people: r.n }; }));
    bars($('countries'), res.countries.map(function (r) { return { name: country(r.name) || 'Не записано', people: r.people, wrote: r.wrote }; }));
    bars($('devices'), res.devices.map(function (r) { return { name: device(r.name) || 'Не записано', people: r.people, wrote: r.wrote }; }));
    $('details').classList.remove('busy');
  }
  var NAMES = { wa: 'WhatsApp', tg: 'Telegram', rev: 'Отзывы школы в Google' };
  var lands; try { lands = new Intl.DisplayNames('ru', { type: 'region' }); } catch (e) {}
  function country(c) { if (c === 'T1') return 'Tor'; if (c === 'XX') return ''; try { return c && lands ? lands.of(c) : c; } catch (e) { return c; } }
  function device(d) { return d === 'other' ? 'Другое' : d; }
  function goal(r) { return NAMES[r.kind] ? NAMES[r.kind] + (r.target && r.kind === 'wa' ? ', +' + r.target.split('/')[1] : '') : r.target ? 'ведёт на ' + r.target : 'кнопка на странице'; }
  function bars(list, items) {
    list.replaceChildren();
    if (!items.length) return list.append(el('li', 'hint', 'Пока никого.'));
    var max = items[0].people || 1;
    items.forEach(function (it) {
      var li = el('li'), row = el('div', 'row'), name = el('span', 'name');
      if (it.path) {
        var a = el('a', '', it.path); a.href = location.origin + '/' + it.path.replace(/^\/+/, ''); a.target = '_blank'; a.rel = 'noopener'; name.append(a);
        title(it.path).then(function (t) { if (t) { a.textContent = t; name.append(el('span', 'sub', it.path)); } });
      } else { name.textContent = it.name; if (it.sub) name.append(el('span', 'sub', it.sub)); }
      var val = el('span', 'val'); val.append(el('b', '', num(it.people)));
      if (it.wrote) val.append(el('span', 'sub', 'нажали: ' + num(it.wrote)));
      row.append(name, val);
      var bar = svg('svg', { viewBox: '0 0 100 6', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      bar.append(svg('rect', { width: Math.max(1, it.people / max * 100), height: 6 }));
      li.append(row, bar); list.append(li);
    });
  }

  /* ---------- single visits, step by step ---------- */
  function time(ts, sec) { return new Intl.DateTimeFormat('ru', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined }).format(new Date(ts)); }
  function dayOf(ts) { return new Date(ts + 8 * 3600e3).toISOString().slice(0, 10); }
  function lasted(ms) { var s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? m + ' мин' + (s % 60 && m < 10 ? ' ' + s % 60 + ' с' : '') : s + ' с'; }
  function visits(skip) {
    var mine = ++listRun, list = $('list');
    list.classList.add('busy'); $('more').hidden = true;
    ask(state.day || state.from, state.day || state.to, '/visits?skip=' + skip + (state.uid ? '&uid=' + state.uid : $('wrote').checked ? '&only=wrote' : '') + '&').then(function (res) {
      if (mine !== listRun) return;
      if (!skip) { list.replaceChildren(); list.dataset.day = ''; }
      $('v-title').textContent = state.uid ? 'Все визиты посетителя ' + code(state.uid) : 'Визиты по шагам';
      $('v-back').hidden = !state.uid; $('wrote').parentNode.hidden = !!state.uid;
      if (!skip && !res.visits.length) list.append(el('p', 'hint', 'Таких визитов нет.'));
      var open = skip ? $('fold').dataset.open === '1' : res.visits.length <= 15 && !res.more;
      res.visits.forEach(function (v) {
        if (!v.steps.length) return;
        var day = dayOf(v.steps[0].ts);
        if (list.dataset.day !== day) { list.dataset.day = day; list.append(el('h3', '', human(day, { weekday: 'long' }))); }
        list.append(card(v, open));
      });
      fold(open); $('fold').hidden = !list.querySelector('details');
      $('more').hidden = !res.more; $('more').onclick = function () { visits(skip + res.visits.length); };
      list.classList.remove('busy');
    }).catch(function (e) { if (mine === listRun) { list.classList.remove('busy'); failed(e); } });
  }
  function code(uid) { return uid.replace(/-/g, '').slice(0, 4).toUpperCase(); }
  function fold(open) { $('fold').dataset.open = open ? '1' : ''; $('fold').textContent = open ? 'Свернуть все' : 'Развернуть все'; }
  function card(v, open) {
    var box = el('details', 'visit'), head = el('summary'), first = v.steps[0], last = v.steps[v.steps.length - 1], about = v.steps.find(function (s) { return s.device; }) || first;
    var views = v.steps.filter(function (s) { return s.kind === 'view'; }).length;
    box.open = open;
    var top = el('span', 'top-line'); top.append(el('b', '', time(first.ts)), el('span', '', 'из: ' + (first.src || 'прямой заход')));
    ['wa', 'tg', 'rev'].forEach(function (k) { if (v.steps.some(function (s) { return s.kind === k; })) top.append(el('span', 'tag ' + k, NAMES[k])); });
    var facts = [country(about.country), device(about.device), 'страниц: ' + views];
    if (last.ts - first.ts >= 1000) facts.push('на сайте ' + lasted(last.ts - first.ts));
    if (v.of > 1) facts.push('визит ' + v.n + ' из ' + v.of);
    head.append(top, el('span', 'sub', facts.filter(Boolean).join(', ')));
    var who = el('button', 'plain', 'Посетитель ' + code(v.uid)); who.type = 'button'; who.disabled = !!state.uid;
    who.addEventListener('click', function () { state.uid = v.uid; visits(0); $('visits').scrollIntoView(); });
    var ol = el('ol');
    if (first.tag) ol.append(el('li', 'sub', 'Метка в ссылке: ' + first.tag));
    v.steps.forEach(function (s, i) {
      var next = v.steps[i + 1];
      // a tap on an inside link and the page it opened are one step
      if (s.kind === 'click' && next && next.kind === 'view' && next.ts - s.ts < 15e3 && s.target.split('#')[0] === next.path && s.target.split('#')[0] !== s.path) return;
      var li = el('li', s.kind), prev = v.steps[i - 1];
      li.append(el('time', '', time(s.ts, true)));
      var t = el('div');
      if (s.kind === 'view') {
        t.append('Открыл страницу '); var a = el('a', '', s.path); a.href = location.origin + '/' + s.path.replace(/^\/+/, ''); a.target = '_blank'; a.rel = 'noopener'; t.append(a);
        title(s.path).then(function (x) { if (x) a.textContent = x; });
        var sub = [s.path];
        if (prev && prev.kind === 'click' && s.ts - prev.ts < 15e3 && prev.target.split('#')[0] === s.path && prev.path !== s.path) sub.push('по ссылке «' + prev.label + '»');
        var to = v.steps.slice(i + 1).find(function (x) { return x.kind === 'view'; }) || last;
        if (to.ts - s.ts >= 1000) sub.push('на странице ' + (to === last && to.kind !== 'view' ? 'не меньше ' : '') + lasted(to.ts - s.ts));
        t.append(el('span', 'sub', sub.join(', ')));
      } else {
        t.append('Нажал ' + (s.label ? '«' + s.label + '»' : NAMES[s.kind] || 'кнопку'));
        var at = { menu: 'в меню', bar: 'в нижней панели', footer: 'внизу страницы' }[s.place] || (s.place ? 'в блоке «' + s.place + '»' : '');
        t.append(el('span', 'sub', [goal(s), at].filter(Boolean).join(', ')));
      }
      li.append(t); ol.append(li);
    });
    box.append(head, who, ol);
    return box;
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
  document.querySelectorAll('.periods button').forEach(function (b) { b.addEventListener('click', function () { range(preset(b)); }); });
  ['from', 'to'].forEach(function (id) { $(id).addEventListener('change', function () {
    var a = $('from').value, b = $('to').value; if (!a || !b) return;
    if (a > b) { if (id === 'from') b = a; else a = b; }
    range([a, b]);
  }); });
  $('wrote').addEventListener('change', function () { visits(0); });
  $('v-back').addEventListener('click', function () { state.uid = ''; visits(0); });
  $('fold').addEventListener('click', function () { var o = !$('fold').dataset.open; $('list').querySelectorAll('details').forEach(function (d) { d.open = o; }); fold(o); });
  var timer;
  addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(function () { if (!$('board').hidden) { draw(); mark(); } }, 150); });
  function range(p) { state.from = p[0]; state.to = p[1]; load(); }
  if (token()) range(preset(document.querySelector('.periods [data-days="7"]'))); else $('login').hidden = false;
})();
