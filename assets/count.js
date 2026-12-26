// BaliLocal's own visit counter. Sends events to our Worker (_stats/worker.js). Events and fields: _stats/README.md.
// Random visitor number, no cookies, no IP, nothing typed into forms. The owner's browsers are skipped (/admin/ sets noCount).
// The visitor's choice comes from choice.js: "no" sends nothing; without an answer in Europe the number lives only until the tab closes.
(function () {
  var API = 'https://api.gobalilocal.com/v', d = document, s, shown = 0;
  if (location.hostname !== 'gobalilocal.com' || navigator.webdriver) return;

  /* ---------- storage and choice ---------- */
  var choice = window.blChoice || { get: function () { return ''; }, europe: false };
  function lasting() { return choice.get() === 'yes' || !choice.europe; }
  function store() { return lasting() ? localStorage : sessionStorage; }
  function read(k) { try { return JSON.parse(store().getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { store().setItem(k, JSON.stringify(v)); } catch (e) {} }
  function off() { try { if (localStorage.getItem('noCount') === '1') return true; } catch (e) {} return choice.get() === 'no'; }
  function rnd() { return Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

  /* ---------- visit: 30 quiet minutes or a new outside source start a new one ---------- */
  function source() {
    var q = new URLSearchParams(location.search), ref = '';
    function mark(k) { var v = (q.get(k) || '').slice(0, 80); return /@/.test(v) ? '' : v; }   // never an email address
    // blRef: the outside referrer, saved by the language redirect in <head>, which would otherwise hide it
    try { var r = sessionStorage.getItem('blRef') || d.referrer; ref = r ? new URL(r).hostname : ''; sessionStorage.removeItem('blRef'); } catch (e) {}
    if (/(^|\.)gobalilocal\.com$/.test(ref)) ref = '';
    // ad clicks are recognised by the mark the ad system adds; the mark itself is not kept
    var ad = q.get('gclid') || q.get('gbraid') || q.get('wbraid') ? 'google' : q.get('yclid') ? 'yandex' : q.get('msclkid') ? 'bing' : q.get('ttclid') ? 'tiktok' : '';
    return { ref: ref, utm: mark('utm_source'), medium: mark('utm_medium'), campaign: mark('utm_campaign'), term: mark('utm_term'), content: mark('utm_content'), ad: ad };
  }
  function visit(from) {
    var now = Date.now(), old = read('blVisit') || s, had = old && old.from || {};
    s = old && old.uid ? old : null;
    var fresh = from && (from.ref || from.utm || from.ad) && (from.ref !== (had.ref || '') || from.utm !== (had.utm || '') || from.campaign !== (had.campaign || '') || from.ad !== (had.ad || ''));
    if (!s || now - s.t > 18e5 || fresh) s = { uid: (s && s.uid) || rnd(), sid: rnd(), from: from || {} };
    s.t = now; save('blVisit', s);
  }

  /* ---------- sending: an event that did not get through waits in the browser for up to a day ---------- */
  function post(ev) {
    return fetch(API, { method: 'POST', body: JSON.stringify(ev), keepalive: true }).then(function (r) { if (!r.ok) throw new Error(r.status); });
  }
  function keep(ev) { var q = read('blQueue') || []; q.push(ev); save('blQueue', q.slice(-30)); }
  function flush() {
    if (off()) return;
    var q = (read('blQueue') || []).filter(function (e) { return Date.now() - e.at < 864e5; });
    if (!q.length) return;
    var ev = q[0];
    post(Object.assign({}, ev, { age: Date.now() - ev.at })).then(function () {
      save('blQueue', (read('blQueue') || []).filter(function (e) { return e.eid !== ev.eid; })); flush();
    }).catch(function () {});                            // still offline or blocked: try again on the next page
  }
  function send(kind, what, leaving) {
    if (off()) return;
    if (kind !== 'time') visit(kind === 'view' ? source() : null); else if (!s) return;
    var ev = Object.assign({ eid: rnd(), kind: kind, uid: s.uid, sid: s.sid, path: location.pathname, at: Date.now() }, s.from, what);
    if (leaving && navigator.sendBeacon && navigator.sendBeacon(API, JSON.stringify(ev))) return;
    post(ev).catch(function () { keep(ev); });
  }

  /* ---------- page views and visible time ---------- */
  function view() { shown = Date.now(); send('view'); flush(); }
  function start() {
    if (d.visibilityState === 'hidden') return d.addEventListener('visibilitychange', start, { once: true });
    view();
  }
  function left() {
    var sec = shown ? Math.round((Date.now() - shown) / 1000) : 0; shown = 0;
    if (sec > 0) send('time', { val: Math.min(sec, 1800) }, true);
  }
  start();
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') left(); else if (s && Date.now() - s.t > 18e5) view(); else if (s && !shown) shown = Date.now(); });
  addEventListener('pagehide', left);
  addEventListener('pageshow', function (e) { if (e.persisted) view(); });
  addEventListener('online', flush);
  d.addEventListener('blchoice', function () { if (choice.get() === 'yes') { var now = s; if (now) save('blVisit', now); else view(); } });

  /* ---------- taps on links and buttons, sent forms (only the fact, never the fields) ---------- */
  function words(e) { return (e.getAttribute('aria-label') || (e.querySelector('h2, h3') || e).innerText || (e.querySelector('img') || {}).alt || '').replace(/\s+/g, ' ').trim().slice(0, 100); }
  function place(e) {                                  // where on the page: menu, bottom bar, footer or the heading above
    if (e.closest('.mbar, .fab')) return 'bar';
    if (e.closest('header, .hdr, .nav')) return 'menu';
    if (e.closest('footer')) return 'footer';
    for (var box = e.parentElement; box; box = box.parentElement) {
      var above = Array.from(box.querySelectorAll('h1, h2, h3')).filter(function (h) { return !e.contains(h) && h.compareDocumentPosition(e) & 4; }).pop();
      if (above) return words(above);
    }
    return '';
  }
  function tap(e) {
    var a = e.target.closest && e.target.closest('a[href], button, summary');
    if (!a || a.closest('[data-stats-bar], [data-stats-choice]') || (a.type === 'submit' && a.form) || (e.type === 'auxclick' && e.button !== 1)) return;
    var link = a.tagName === 'A', target = '';
    if (link) target = a.host === location.host ? a.pathname + a.hash : a.host ? a.host + a.pathname : a.protocol + a.pathname;   // no query strings
    var kind = !link ? 'click' : a.hostname === 'wa.me' ? 'wa' : a.hostname === 't.me' ? 'tg' : a.protocol === 'mailto:' ? 'mail' : a.dataset.out === 'school_reviews' ? 'rev' : 'click';
    send(kind, { target: target.slice(0, 200), label: words(a), place: place(a) }, link);
  }
  d.addEventListener('click', tap, true); d.addEventListener('auxclick', tap, true);
  d.addEventListener('submit', function (e) { send('form', { target: e.target.id || '', label: words(e.target.querySelector('[type=submit], button') || e.target), place: place(e.target) }, true); }, true);
})();
