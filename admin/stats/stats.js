// Owner-only statistics. The page holds no data: it shows our Worker (_stats/worker.js) the GitHub sign-in
// the CMS keeps in this browser, and the Worker answers only people who can edit the site.
// The Worker sends the events of the period; visits, sources, funnels and goals are added up here.
// Goals and funnels: /data/stats.json (in the CMS «Цели статистики»). Events: _stats/README.md.
(function () {
  'use strict';
  var API = 'https://api.gobalilocal.com', TZ = 'Asia/Makassar';
  var $ = function (id) { return document.getElementById(id); };
  var state = { from: '', to: '', day: '', channel: '', tab: 'over', uid: '', only: false, funnel: 0, shown: 40, open: null };
  var data = { visits: [], days: [], since: {} }, setup = { goals: [], funnels: [] }, run = 0;

  function token() { try { return (JSON.parse(localStorage.getItem('sveltia-cms.user')) || {}).token || ''; } catch (e) { return ''; } }
  function showLogin(text) { run++; $('board').hidden = true; $('login').hidden = false; say(text || ''); }
  function say(text) { $('msg').textContent = text; $('msg').hidden = !text; }
  function failed(e) {
    if (e.login) return showLogin('Вход в админку устарел или у этого GitHub нет доступа к сайту. Войдите заново.');
    say('Статистика сейчас не отвечает. Обновите страницу через минуту.');
  }

  /* ---------- dates: Bali time, as YYYY-MM-DD ---------- */
  function dayOf(ts) { return new Date(ts + 8 * 3600e3).toISOString().slice(0, 10); }
  function today() { return dayOf(Date.now()); }
  function shift(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function human(iso, opt) { return new Intl.DateTimeFormat('ru', Object.assign({ timeZone: 'UTC', day: 'numeric', month: 'long' }, opt)).format(new Date(iso + 'T00:00:00Z')); }
  function time(ts, sec) { return new Intl.DateTimeFormat('ru', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined }).format(new Date(ts)); }
  function moment(ts) { return human(dayOf(ts)) + ', ' + time(ts); }
  function lasted(s) { s = Math.round(s); var m = Math.floor(s / 60); return m ? m + ' мин' + (s % 60 && m < 10 ? ' ' + s % 60 + ' с' : '') : s + ' с'; }
  function num(n) { return Math.round(n).toLocaleString('ru'); }
  function part(a, b) { return b ? (a / b * 100).toLocaleString('ru', { maximumFractionDigits: a / b < .1 ? 1 : 0 }) + '%' : '–'; }

  /* ---------- DOM helpers: text goes in as text, never as HTML ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(tag, attrs) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function card(title, hint) { var s = el('section', 'card'); s.append(el('h2', '', title)); if (hint) s.append(el('p', 'hint', hint)); return s; }
  function pair() { var g = el('div', 'grid2'); g.append.apply(g, arguments); return g; }
  function button(text, act, cls) { var b = el('button', cls || 'plain', text); b.type = 'button'; b.addEventListener('click', act); return b; }

  /* ---------- load ---------- */
  function ask(after) {
    return fetch(API + '/rows?from=' + state.from + '&to=' + state.to + '&after=' + after, { headers: { Authorization: 'Bearer ' + token() } }).then(function (r) {
      if (r.ok) return r.json();
      var e = new Error('HTTP ' + r.status); e.login = r.status === 401; throw e;
    });
  }
  function all(first, list) {                         // the Worker answers 4000 rows at a time
    list = list.concat(first.rows);
    return first.more ? ask(list[list.length - 1][0]).then(function (next) { return all(next, list); }) : list;
  }
  function load() {
    var mine = ++run, first;
    state.day = ''; state.uid = ''; state.shown = 40;
    document.querySelectorAll('.periods button').forEach(function (b) { var p = preset(b); b.setAttribute('aria-pressed', String(p[0] === state.from && p[1] === state.to)); });
    $('from').value = state.from; $('to').value = state.to; $('from').max = $('to').max = today();
    $('login').hidden = true; $('board').hidden = false; $('board').classList.add('busy'); say('');
    ask(0).then(function (res) { first = res; return all(res, []); }).then(function (rows) {
      if (mine !== run) return;
      localStorage.setItem('noCount', '1');           // this browser belongs to the owner: assets/count.js skips it
      build(first, rows); channels(); draw();
      $('board').classList.remove('busy');
    }).catch(function (e) { if (mine === run) { $('board').classList.remove('busy'); failed(e); } });
  }
  function preset(b) { var to = shift(today(), -(b.dataset.back || 0)); return [shift(to, 1 - b.dataset.days), to]; }

  /* ---------- rows -> visits ---------- */
  var CHANNELS = { ai: 'AI-сервисы', search: 'Поиск', social: 'Соцсети', ads: 'Реклама', messenger: 'Мессенджеры', email: 'Почта', campaign: 'Метка в ссылке', referral: 'Другие сайты', direct: 'Прямой или неизвестный' };
  // events of 25–26.12.2026 carry only the source name
  var EARLY = { ChatGPT: 'ai', Perplexity: 'ai', Gemini: 'ai', Copilot: 'ai', Claude: 'ai', Google: 'search', Bing: 'search', 'Яндекс': 'search', DuckDuckGo: 'search', Baidu: 'search', Yahoo: 'search',
    Threads: 'social', Instagram: 'social', Facebook: 'social', TikTok: 'social', YouTube: 'social', Reddit: 'social', VK: 'social', X: 'social', Telegram: 'messenger', WhatsApp: 'messenger', '': 'direct' };
  function build(first, rows) {
    var by = {}, people = {};
    first.people.forEach(function (p) { people[p[0]] = { first: p[1], before: p[2] }; });
    rows.forEach(function (r) {
      var s = {}; first.cols.forEach(function (c, i) { s[c] = r[i]; });
      (by[s.sid] = by[s.sid] || []).push(s);
    });
    var visits = Object.keys(by).map(function (sid) {
      var steps = by[sid].sort(function (a, b) { return a.ts - b.ts || a.id - b.id; }), f = steps[0], tech = steps.find(function (s) { return s.device; }) || f;
      var v = { sid: sid, uid: f.uid, start: f.ts, day: dayOf(f.ts), src: f.src, channel: f.channel || EARLY[f.src] || 'referral', from: f, country: tech.country, device: tech.device, browser: tech.browser, steps: [], views: [], goals: {} };
      steps.forEach(function (s) {
        if (s.kind === 'time') {                      // visible seconds belong to the last opening of that page
          for (var i = v.views.length - 1; i >= 0; i--) if (v.views[i].path === s.path) { v.views[i].sec = (v.views[i].sec || 0) + s.val; break; }
          return;
        }
        if (s.kind === 'view') v.views.push(s);
        v.steps.push(s);
        setup.goals.forEach(function (g, i) { if (reached(g, s)) { v.goals[i] = (v.goals[i] || 0) + 1; if (g.main && !v.done) v.done = s; } });
      });
      if (!v.steps.length) return null;
      v.length = (steps[steps.length - 1].ts - f.ts) / 1000;
      v.entry = v.steps[0].path; v.exit = v.steps[v.steps.length - 1].path;
      return v;
    }).filter(function (v) { return v && v.day >= state.from && v.day <= state.to; }).sort(function (a, b) { return a.start - b.start; });
    var count = {};
    visits.forEach(function (v) {
      var p = people[v.uid] || { first: v.start, before: 0 };
      count[v.uid] = (count[v.uid] || p.before) + 1; v.n = count[v.uid]; v.first = p.first;
    });
    data.visits = visits.reverse(); data.since = first.since || {};
    data.days = [];
    // days before the counter started are unknown, not zero
    for (var d = data.since.day && data.since.day > state.from ? data.since.day : state.from; d <= state.to; d = shift(d, 1)) data.days.push(d);
    $('since').textContent = !data.since.day ? 'Счётчик запущен, первых посетителей ещё не было. ' : 'Счётчик работает с ' + human(data.since.day) + '. ' +
      (data.since.whole ? 'Каналы, метки, точное время на странице и браузер пишутся с ' + human(data.since.whole) + '. ' : '');
  }
  function reached(g, s) {
    if (g.event !== s.kind) return false;
    return !g.match || [s.path, s.target, s.label, s.place].some(function (x) { return x && x.toLowerCase().indexOf(g.match.toLowerCase()) >= 0; });
  }
  function picked() { return data.visits.filter(function (v) { return (!state.day || v.day === state.day) && (!state.channel || v.channel === state.channel); }); }

  /* ---------- sums ---------- */
  function sums(list) {
    var people = {}, done = 0, views = 0;
    list.forEach(function (v) { people[v.uid] = 1; if (v.done) done++; views += v.views.length; });
    return { visits: list.length, people: Object.keys(people).length, done: done, views: views };
  }
  function group(list, key) {                         // visits by a feature -> [{name, visits, people, done}], biggest first
    var by = {};
    list.forEach(function (v) { var k = key(v); if (k == null) return; (by[k] = by[k] || []).push(v); });
    return Object.keys(by).map(function (k) { return Object.assign({ name: k, list: by[k] }, sums(by[k])); }).sort(function (a, b) { return b.visits - a.visits || b.done - a.done; });
  }
  function tally(items) { var by = {}; items.forEach(function (k) { by[k] = (by[k] || 0) + 1; }); return Object.keys(by).map(function (k) { return [k, by[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); }

  /* ---------- tables ---------- */
  function table(cols, rows, opt) {
    opt = opt || {};
    if (!rows.length) return el('p', 'hint', opt.empty || 'За эти дни пусто.');
    var box = el('div', 'scroll'), t = el('table'), h = el('tr'), body = el('tbody'), head = el('thead');
    cols.forEach(function (c) { var th = el('th', '', c); th.scope = 'col'; h.append(th); });
    head.append(h); t.append(head, body); box.append(t);
    var limit = opt.limit || 15;
    function fill(n) { body.replaceChildren(); rows.slice(0, n).forEach(function (r) {
      var tr = el('tr'); r.forEach(function (x, i) { var c = el(i ? 'td' : 'th'); if (!i) c.scope = 'row'; c.append(x == null ? '' : typeof x === 'number' ? num(x) : x); tr.append(c); }); body.append(tr);
    }); }
    fill(limit);
    if (rows.length <= limit) return box;
    var wrap = el('div'), more = button('Показать все: ' + rows.length, function () { fill(rows.length); more.remove(); });
    wrap.append(box, more); return wrap;
  }
  var FIGURES = ['Визиты', 'Люди', 'Конверсии', '%'];
  function figures(g) { return [g.visits, g.people, g.done, part(g.done, g.visits)]; }
  function page(path) {
    var box = el('span', 'name'), a = el('a', '', path); a.href = location.origin + '/' + path.replace(/^\/+/, ''); a.target = '_blank'; a.rel = 'noopener'; box.append(a);
    title(path).then(function (t) { if (t) { a.textContent = t; box.append(el('span', 'sub', path)); } });
    return box;
  }
  // Page names come from the pages themselves, so new pages need no edits here
  var titles = {};
  function title(path) {
    if (!titles[path]) titles[path] = fetch('/' + path.replace(/^\/+/, ''), { credentials: 'omit' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      return t ? new DOMParser().parseFromString(t, 'text/html').title.replace(/\s+[|—]\s+BaliLocal( Sky)?$/, '').trim() : '';
    }).catch(function () { return ''; });
    return titles[path];
  }
  function tiles(list) {
    var dl = el('dl', 'tiles');
    list.forEach(function (t) { var d = el('div'); d.append(el('dt', '', t[0]), el('dd', '', typeof t[1] === 'number' ? num(t[1]) : t[1])); if (t[2]) d.append(el('dd', 'sub', t[2])); dl.append(d); });
    return dl;
  }

  /* ---------- names ---------- */
  var KINDS = { wa: 'WhatsApp', tg: 'Telegram', rev: 'Отзывы школы в Google', mail: 'Почта', form: 'Форма отправлена', click: 'Кнопка' };
  var lands; try { lands = new Intl.DisplayNames('ru', { type: 'region' }); } catch (e) {}
  function country(c) { if (c === 'T1') return 'Tor'; if (!c || c === 'XX') return ''; try { return lands ? lands.of(c) : c; } catch (e) { return c; } }
  function other(x) { return x === 'other' ? 'Другое' : x; }
  function kindOf(d) { return !d ? '' : d === 'iPhone' || d === 'Android' ? 'Телефон' : d === 'iPad' || d === 'Android tablet' ? 'Планшет' : d === 'other' ? 'Другое' : 'Компьютер'; }
  function system(d) { return { iPhone: 'iOS', iPad: 'iPadOS', 'Android tablet': 'Android', Mac: 'macOS', other: 'Другое' }[d] || d; }
  function source(v) { return v.src || CHANNELS[v.channel]; }
  function goalOf(s) { return KINDS[s.kind] && s.kind !== 'click' ? KINDS[s.kind] + (s.kind === 'wa' && s.target ? ', +' + s.target.split('/')[1] : '') : s.target ? 'ведёт на ' + s.target : 'кнопка на странице'; }
  function named(s) { return s.label ? '«' + s.label + '»' : KINDS[s.kind]; }
  // a tap on an inside link and the page it opened are one step
  function opens(s, next) { return s.kind === 'click' && next && next.kind === 'view' && next.ts - s.ts < 15e3 && s.target.split('#')[0] === next.path && next.path !== s.path; }

  /* ---------- reports ---------- */
  var TABS = [['over', 'Обзор', overview], ['src', 'Источники', sources], ['ai', 'AI', ai], ['pages', 'Страницы', pages], ['funnel', 'Воронка и цели', funnel], ['visits', 'Визиты', visitsTab], ['tech', 'Устройства', tech]];
  function draw() {
    var tab = TABS.find(function (t) { return t[0] === state.tab; }), box = $('report');
    document.querySelectorAll('.tabs button').forEach(function (b) { var on = b.dataset.tab === state.tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    box.replaceChildren();
    if (state.day) { var p = el('p', 'chip', 'Показан только ' + human(state.day, { weekday: 'long' }) + '. '); p.append(button('Показать весь период', function () { pick(state.day); })); box.append(p); }
    tab[2](box, picked());
    hideTip();
  }

  function overview(box, list) {
    var s = sums(list), fresh = {}, back = {}, long = list.filter(function (v) { return v.length > 0; });
    list.forEach(function (v) { (v.n > 1 ? back : fresh)[v.uid] = 1; });
    box.append(tiles([['Визиты', s.visits], ['Люди', s.people], ['Конверсии', s.done, part(s.done, s.visits) + ' визитов'], ['Вернулись снова', Object.keys(back).length, 'впервые: ' + Object.keys(fresh).length],
      ['Средний визит', long.length ? lasted(long.reduce(function (a, v) { return a + v.length; }, 0) / long.length) : '–', 'без визитов в одно действие']]));
    var rows = data.days.map(function (d) {
      var l = data.visits.filter(function (v) { return v.day === d && (!state.channel || v.channel === state.channel); }), x = sums(l);
      x.day = d; x.wa = x.tg = x.more = 0;
      l.forEach(function (v) { if (v.done) x[v.done.kind === 'wa' ? 'wa' : v.done.kind === 'tg' ? 'tg' : 'more']++; });
      return x;
    });
    if (rows.length > 1) {
      var a = card('Сколько людей зашло'), b = card('Визиты с конверсией'), ca = el('div', 'chart'), cb = el('div', 'chart'), key = el('p', 'legend');
      [['wa', 'WhatsApp'], ['tg', 'Telegram'], ['more', 'Другие цели']].forEach(function (k) { var x = el('span'); x.append(el('i', k[0]), k[1]); key.append(x); });
      a.append(ca); b.append(key, cb); var g = pair(a, b); g.classList.add('charts'); box.append(g);
      chart(ca, rows, [{ key: 'people', cls: 'b-people' }]); chart(cb, rows, [{ key: 'wa', cls: 'b-wa' }, { key: 'tg', cls: 'b-tg' }, { key: 'more', cls: 'b-more' }]);
    }
    var days = card('По дням', 'Нажмите на день, и все разделы покажут только его.');
    days.append(table(['День'].concat(FIGURES), rows.slice().reverse().map(function (r) {
      return [button(human(r.day, { weekday: 'short', month: 'short' }).replace('.', ''), function () { pick(r.day); }, 'link' + (r.day === state.day ? ' on' : ''))].concat(figures(r));
    }), { limit: 14 }));
    var from = card('Откуда пришли'); from.append(channelTable(list));
    box.append(pair(days, from));
    box.append(el('p', 'hint', 'Конверсия: визит, в котором человек нажал WhatsApp, Telegram, почту или отправил заявку на вертолёт. Дошло ли сообщение, сайт не знает. Список целей меняется в админке, «Цели статистики».'));
  }
  function channelTable(list) {
    return table(['Канал'].concat(FIGURES), group(list, function (v) { return v.channel; }).map(function (g) {
      return [button(CHANNELS[g.name] || g.name, function () { state.channel = $('channel').value = g.name; go('src'); }, 'link')].concat(figures(g));
    }));
  }

  function sources(box, list) {
    var a = card('Каналы'), b = card('Источники'), c = card('Рекламные кампании и метки', 'Ссылки с UTM-метками: источник, канал, кампания, ключевое слово, объявление.'), d = card('Сайты, с которых перешли', 'Адрес, который передал браузер. Страницу он не сообщает.');
    a.append(channelTable(list));
    b.append(table(['Источник'].concat(FIGURES), group(list, function (v) { return v.channel + '|' + v.src; }).map(function (g) {
      var v = g.list[0], n = el('span', 'name', source(v)); if (v.src) n.append(el('span', 'sub', CHANNELS[v.channel])); return [n].concat(figures(g));
    })));
    c.append(table(['Метки'].concat(FIGURES), group(list, function (v) { var f = v.from, x = [f.utm, f.medium, f.campaign, f.term, f.content]; return x.some(Boolean) ? x.map(function (y) { return y || '–'; }).join(' / ') : null; }).map(function (g) { return [g.name].concat(figures(g)); }), { empty: 'Переходов с метками не было.' }));
    d.append(table(['Сайт'].concat(FIGURES), group(list, function (v) { return v.from.ref || null; }).map(function (g) { return [g.name].concat(figures(g)); }), { empty: 'Браузеры не передали ни одного адреса.' }));
    box.append(pair(a, b), pair(c, d), el('p', 'hint', '«Прямой или неизвестный»: адрес набрали, открыли закладку или ссылку из приложения, которое не говорит, откуда человек. Источник тут не угадан.'));
  }

  function ai(box, all) {
    var list = all.filter(function (v) { return v.channel === 'ai'; }), s = sums(list);
    box.append(tiles([['Визиты из AI', s.visits, part(s.visits, all.length) + ' всех визитов'], ['Люди', s.people], ['Конверсии', s.done, part(s.done, s.visits) + ' визитов']]));
    var a = card('Какие AI-сервисы'), b = card('На какие страницы пришли'), c = card('Что делали дальше', 'Действия после первой страницы, сколько раз.');
    var none = { empty: 'Переходов из AI-сервисов за эти дни не было.' };
    a.append(table(['Сервис'].concat(FIGURES), group(list, function (v) { return v.src; }).map(function (g) { return [g.name].concat(figures(g)); }), none));
    b.append(table(['Страница'].concat(FIGURES), group(list, function (v) { return v.entry; }).map(function (g) { return [page(g.name)].concat(figures(g)); }), none));
    c.append(table(['Действие', 'Раз'], tally([].concat.apply([], list.map(function (v) { return after(v); }))).map(function (x) { return [x[0], x[1]]; }), none));
    box.append(a, pair(b, c));
    if (list.length) { var d = card('Визиты из AI по шагам'); list.slice(0, 40).forEach(function (v) { d.append(visit(v, list.length <= 5)); }); box.append(d); }
    var n = card('Что здесь считается');
    ['Визит попадает сюда, только если AI-сервис назвал себя: адресом сайта (chatgpt.com, perplexity.ai, claude.ai, gemini.google.com, copilot.microsoft.com и другие) или меткой utm_source.',
      'AI-ответы внутри поиска Google и Bing приходят как обычный поиск, отличить их нельзя. Если приложение не назвало себя, визит в строке «Прямой или неизвестный».',
      'AI-боты, которые читают сайт, сюда не входят. Они не запускают счётчик, а хостинг GitHub Pages не даёт журнала посещений.'].forEach(function (t) { n.append(el('p', 'hint', t)); });
    box.append(n);
  }
  function after(v) {
    return v.steps.slice(1).filter(function (s, i) { return !opens(s, v.steps[i + 2]); }).map(function (s) { return s.kind === 'view' ? 'Открыл страницу ' + s.path : 'Нажал ' + named(s); });
  }

  function pages(box, list) {
    var by = {}, moves = [];
    function at(p) { return by[p] = by[p] || { path: p, views: 0, people: {}, ins: 0, outs: 0, sec: 0, timed: 0, done: 0 }; }
    list.forEach(function (v) {
      v.views.forEach(function (s, i) {
        var x = at(s.path); x.views++; x.people[v.uid] = 1; if (s.sec) { x.sec += s.sec; x.timed++; }
        var next = v.views[i + 1]; if (next && next.path !== s.path) moves.push(s.path + ' → ' + next.path);
      });
      at(v.entry).ins++; at(v.exit).outs++; if (v.done) at(v.done.path).done++;
    });
    var a = card('Страницы', 'Входы: с неё начали визит. Уходы: на ней закончили. Время: сколько страница была на экране.');
    a.append(table(['Страница', 'Просмотры', 'Люди', 'Входы', 'Уходы', 'Время', 'Конверсии'], Object.values(by).sort(function (x, y) { return y.views - x.views; }).map(function (x) {
      return [page(x.path), x.views, Object.keys(x.people).length, x.ins, x.outs, x.timed ? lasted(x.sec / x.timed) : '–', x.done];
    }), { limit: 20 }));
    var b = card('С каких страниц начинают'), c = card('Куда идут дальше', 'С какой страницы на какую, сколько раз.'), d = card('Что нажимают', 'Все ссылки, кнопки и раскрытые вопросы.');
    b.append(table(['Страница'].concat(FIGURES), group(list, function (v) { return v.entry; }).map(function (g) { return [page(g.name)].concat(figures(g)); })));
    c.append(table(['Переход', 'Раз'], tally(moves)));
    d.append(table(['Кнопка или ссылка', 'Раз'], tally([].concat.apply([], list.map(function (v) { return v.steps.filter(function (s) { return s.kind !== 'view'; }).map(function (s) { return named(s) + '\n' + goalOf(s); }); }))).map(function (x) {
      var p = x[0].split('\n'), n = el('span', 'name', p[0]); n.append(el('span', 'sub', p[1])); return [n, x[1]];
    })));
    box.append(a, b, pair(c, d));
  }

  function plainPath(p) { return p.replace(/^\/(ru|uk|id|tr|zh)(?=\/)/, ''); }
  function funnel(box, list) {
    var f = setup.funnels, every = { name: 'Все услуги', pages: [].concat.apply([], f.map(function (x) { return x.pages; })) }, sets = [every].concat(f), now = sets[state.funnel] || every;
    function opened(v, set) { return v.views.find(function (s) { return set.pages.some(function (p) { return plainPath(s.path).indexOf(p) === 0; }); }); }
    function wrote(v, from) { return v.steps.some(function (s) { return s.ts >= from.ts && setup.goals.some(function (g) { return g.main && reached(g, s); }); }); }
    var a = card('Воронка: ' + now.name.toLowerCase(), 'Сколько визитов дошло до каждого шага.');
    if (sets.length > 2) {
      var pickers = el('div', 'periods'); sets.forEach(function (x, i) { var b = button(x.name, function () { state.funnel = i; draw(); }, 'small'); b.setAttribute('aria-pressed', String(x === now)); pickers.append(b); }); a.append(pickers);
    }
    var saw = list.filter(function (v) { return opened(v, now); }), did = saw.filter(function (v) { return wrote(v, opened(v, now)); });
    var ol = el('ol', 'bars'), last = 0;
    [['Зашли на сайт', list], ['Открыли страницу услуги', saw], ['После этого написали или отправили заявку', did]].forEach(function (x, i) {
      var li = el('li'), row = el('div', 'row'), val = el('span', 'val'); val.append(el('b', '', num(x[1].length)));
      if (i) val.append(el('span', 'sub', part(x[1].length, last) + ' от прошлого шага, ушли ' + num(last - x[1].length)));
      row.append(el('span', 'name', x[0]), val);
      var bar = svg('svg', { viewBox: '0 0 100 6', preserveAspectRatio: 'none', 'aria-hidden': 'true' }); bar.append(svg('rect', { width: list.length ? x[1].length / list.length * 100 : 0, height: 6 }));
      li.append(row, bar); ol.append(li); last = x[1].length;
    });
    a.append(ol);
    var past = list.filter(function (v) { return v.done && !opened(v, now); }).length;
    if (past) a.append(el('p', 'hint', 'Ещё ' + num(past) + ' написали, не открывая ' + (now === every ? 'страниц услуг' : 'эту страницу') + '.'));

    var b = card('Цели');
    b.append(table(['Цель', 'Раз', 'Визиты', 'Люди', '%'], setup.goals.map(function (g, i) {
      var hit = list.filter(function (v) { return v.goals[i]; }), n = el('span', 'name', g.name); if (g.main) n.append(el('span', 'sub', 'считается конверсией'));
      return [n, hit.reduce(function (t, v) { return t + v.goals[i]; }, 0), hit.length, sums(hit).people, part(hit.length, list.length)];
    }), { empty: 'Цели не заданы.' }));
    var gone = list.filter(function (v) { return !v.done; }), c = card('Где уходят, не написав', 'Последняя страница визита без конверсии.');
    c.append(table(['Страница', 'Ушли'], tally(gone.map(function (v) { return v.exit; })).map(function (x) { return [page(x[0]), x[1]]; })));
    var d = card('Где решают написать', 'Страница и место, с которых сделали первое целевое действие.');
    d.append(table(['Страница и место', 'Визиты'], tally(list.filter(function (v) { return v.done; }).map(function (v) { return v.done.path + '\n' + named(v.done) + (where(v.done) ? ', ' + where(v.done) : ''); })).map(function (x) {
      var p = x[0].split('\n'), n = page(p[0]); n.append(el('span', 'sub', p[1])); return [n, x[1]];
    })));
    box.append(a, b, pair(c, d));
  }

  function tech(box, list) {
    function one(name, key) { var c = card(name); c.append(table([name].concat(FIGURES), group(list, function (v) { return key(v) || 'Не записано'; }).map(function (g) { return [g.name].concat(figures(g)); }))); return c; }
    box.append(pair(one('Устройство', function (v) { return kindOf(v.device); }), one('Система', function (v) { return system(v.device); })),
      pair(one('Браузер', function (v) { return other(v.browser); }), one('Страна', function (v) { return country(v.country); })),
      el('p', 'hint', 'Страну определяет Cloudflare по подключению, город и IP мы не сохраняем. iPad в обычном режиме называет себя Mac, поэтому может попасть в компьютеры.'));
  }

  /* ---------- single visits, step by step ---------- */
  function visitsTab(box, list) {
    var c = card(state.uid ? 'Все визиты посетителя ' + code(state.uid) : 'Визиты по шагам', 'Кто пришёл, откуда, что открывал и нажимал. Посетители безымянные: номер принадлежит браузеру, нажмите на него, чтобы увидеть остальные визиты этого человека за период.');
    if (state.uid) list = data.visits.filter(function (v) { return v.uid === state.uid; }); else if (state.only) list = list.filter(function (v) { return v.done; });
    var open = state.open == null ? list.length <= 10 : state.open, tools = el('div', 'tools');
    if (state.uid) tools.append(button('Показать всех', function () { state.uid = ''; draw(); }));
    else { var l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = state.only; i.addEventListener('change', function () { state.only = i.checked; state.shown = 40; draw(); }); l.append(i, ' Только визиты с конверсией'); tools.append(l); }
    if (list.length) tools.append(button(open ? 'Свернуть все' : 'Развернуть все', function () { state.open = !open; draw(); }));
    c.append(tools);
    if (!list.length) c.append(el('p', 'hint', 'Таких визитов нет.'));
    var day = '';
    list.slice(0, state.shown).forEach(function (v) { if (v.day !== day) { day = v.day; c.append(el('h3', '', human(day, { weekday: 'long' }))); } c.append(visit(v, open)); });
    if (list.length > state.shown) c.append(button('Показать ещё', function () { state.shown += 40; draw(); }, 'btn ghost'));
    box.append(c);
  }
  function code(uid) { return uid.replace(/-/g, '').slice(0, 4).toUpperCase(); }
  function where(s) { return { menu: 'в меню', bar: 'в плавающей кнопке', footer: 'внизу страницы' }[s.place] || (s.place ? 'в блоке «' + s.place + '»' : ''); }
  function visit(v, open) {
    var box = el('details', 'visit'), head = el('summary'), top = el('span', 'top-line'); box.open = open;
    top.append(el('b', '', time(v.start)), el('span', '', source(v)));
    if (v.channel === 'ai') top.append(el('span', 'tag', 'AI'));
    ['wa', 'tg', 'form', 'mail', 'rev'].forEach(function (k) { if (v.steps.some(function (s) { return s.kind === k; })) top.append(el('span', 'tag ' + k, KINDS[k])); });
    head.append(top, el('span', 'sub', [country(v.country), kindOf(v.device) && kindOf(v.device) + ' (' + [system(v.device), other(v.browser)].filter(Boolean).join(', ') + ')', 'страниц: ' + v.views.length, v.length >= 1 && 'на сайте ' + lasted(v.length), v.n > 1 && v.n + '-й визит'].filter(Boolean).join(', ')));
    box.append(head);
    var made = false; function fill() { if (box.open && !made) { made = true; box.append(steps(v)); } }
    box.addEventListener('toggle', fill); fill();
    return box;
  }
  function steps(v) {
    var box = el('div'), f = v.from, ol = el('ol');
    if (state.uid !== v.uid) box.append(button('Посетитель ' + code(v.uid), function () { state.uid = v.uid; go('visits'); }));
    if (v.n > 1) box.append(el('p', 'sub', 'Первый раз был ' + moment(v.first)));
    if (f.ref) box.append(el('p', 'sub', 'Пришёл с сайта ' + f.ref));
    var marks = [['источник', f.utm], ['канал', f.medium], ['кампания', f.campaign], ['ключевое слово', f.term], ['объявление', f.content]].filter(function (x) { return x[1]; });
    if (marks.length) box.append(el('p', 'sub', 'Метки: ' + marks.map(function (x) { return x.join(' '); }).join(', ')));
    v.steps.forEach(function (s, i) {
      if (opens(s, v.steps[i + 1])) return;
      var li = el('li', s.kind), t = el('div'), prev = v.steps[i - 1];
      li.append(el('time', '', time(s.ts, true)), t);
      if (s.kind === 'view') {
        t.append('Открыл страницу '); var n = page(s.path); n.className = ''; t.append(n);
        var sub = []; if (prev && opens(prev, s)) sub.push('по ссылке «' + prev.label + '»');
        if (s.sec) sub.push('на экране ' + lasted(s.sec));
        if (sub.length) t.append(el('span', 'sub', sub.join(', ')));
      } else t.append(s.kind === 'form' ? 'Отправил форму ' + named(s) : 'Нажал ' + named(s), el('span', 'sub', [goalOf(s), where(s)].filter(Boolean).join(', ')));
      ol.append(li);
    });
    box.append(ol); return box;
  }

  /* ---------- column chart, one column (or stack) per day ---------- */
  function niceMax(v) {
    if (v <= 4) return 4;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    return [1, 2, 4, 6, 8, 10].map(function (m) { return m * p; }).find(function (m) { return m >= v && m % 2 === 0; }) || 10 * p;
  }
  function chart(box, rows, series) {
    var W = Math.max(260, box.clientWidth), H = 170, L = 30, B = 22, T = 8;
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
      var g = svg('g', { 'class': 'day' + (r.day === state.day ? ' on' : ''), tabindex: 0, role: 'button', 'aria-label': tipText(r).replace(/\n/g, ', ') });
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
  function tipText(r) { return human(r.day, { weekday: 'short' }) + '\nЛюди: ' + num(r.people) + '\nВизиты: ' + num(r.visits) + '\nКонверсии: ' + num(r.done); }
  function tip(r, x, y) {
    var t = $('tip'); t.textContent = tipText(r); t.hidden = false;
    var w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px';
    t.style.top = Math.max(8, y - h - 10) + 'px';
  }
  function hideTip() { $('tip').hidden = true; }

  /* ---------- controls ---------- */
  function pick(day) { state.day = state.day === day ? '' : day; state.shown = 40; draw(); }
  function go(tab) { state.tab = tab; draw(); $('report').focus({ preventScroll: true }); if ($('board').getBoundingClientRect().top < 0) $('board').scrollIntoView(); }
  function channels() {
    var have = {}; data.visits.forEach(function (v) { have[v.channel] = (have[v.channel] || 0) + 1; });
    if (state.channel) have[state.channel] = have[state.channel] || 0;
    $('channel').replaceChildren.apply($('channel'), [new Option('Отовсюду', '')].concat(Object.keys(CHANNELS).filter(function (c) { return c in have; }).map(function (c) { return new Option(CHANNELS[c] + ' (' + have[c] + ')', c); })));
    $('channel').value = state.channel;
  }
  $('channel').addEventListener('change', function () { state.channel = $('channel').value; state.shown = 40; draw(); });
  TABS.forEach(function (t, i) {
    var b = button(t[1], function () { state.uid = ''; go(t[0]); }, ''); b.setAttribute('role', 'tab'); b.dataset.tab = t[0];
    b.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
      var next = document.querySelectorAll('.tabs button')[n]; if (next) { next.click(); next.focus(); }
    });
    document.querySelector('.tabs').append(b);
  });
  function range(p) { state.from = p[0]; state.to = p[1]; load(); }
  document.querySelectorAll('.periods button[data-days]').forEach(function (b) { b.addEventListener('click', function () { range(preset(b)); }); });
  ['from', 'to'].forEach(function (id) { $(id).addEventListener('change', function () {
    var a = $('from').value, b = $('to').value; if (!a || !b) return;
    if (a > b) { if (id === 'from') b = a; else a = b; }
    range([a, b]);
  }); });
  var timer, wide = innerWidth;
  addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(function () { if (innerWidth !== wide && !$('board').hidden && state.tab === 'over') { wide = innerWidth; draw(); } }, 150); });

  if (!token()) $('login').hidden = false;
  else fetch('/data/stats.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (s) { setup = { goals: s.goals || [], funnels: s.funnels || [] }; })
    .catch(function () { say('Не удалось прочитать цели из /data/stats.json, конверсии не посчитаны.'); })
    .then(function () { range(preset(document.querySelector('.periods [data-days="7"]'))); });
})();
