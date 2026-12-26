// BaliLocal's own visit counter: page views and tapped links and buttons go to our Worker (_stats/worker.js).
// Random visitor number in localStorage, no cookies, no personal data. The owner's browsers are skipped (/admin/ sets noCount).
(function () {
  var API = 'https://api.gobalilocal.com/v', d = document, s;
  if (location.hostname !== 'gobalilocal.com' || navigator.webdriver) return;
  function rnd() { return Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function off() { try { return localStorage.getItem('noCount') === '1'; } catch (e) { return false; } }
  function mark(k) { return (new URLSearchParams(location.search).get(k) || '').slice(0, 60); }
  function visit() {                                   // a new visit starts after 30 quiet minutes; its source stays with it
    var now = Date.now();
    s = read('blVisit') || s;
    if (!s || !s.uid || now - s.t > 18e5) {
      var ref = '';
      // blRef: the outside referrer, saved by the language redirect in <head>, which would otherwise hide it
      try { var r = sessionStorage.getItem('blRef') || d.referrer; ref = r ? new URL(r).hostname : ''; } catch (e) {}
      if (/(^|\.)gobalilocal\.com$/.test(ref)) ref = '';
      s = { uid: (s && s.uid) || rnd(), sid: rnd(), ref: ref, utm: mark('utm_source'), tag: [mark('utm_source'), mark('utm_medium'), mark('utm_campaign'), mark('utm_content')].filter(Boolean).join(' / ') };
    }
    try { sessionStorage.removeItem('blRef'); } catch (e) {}
    s.t = now; save('blVisit', s);
  }
  function send(kind, what) {
    if (off()) return;
    visit();
    var body = JSON.stringify(Object.assign({ kind: kind, uid: s.uid, sid: s.sid, ref: s.ref, utm: s.utm, tag: s.tag, path: location.pathname }, what));
    if (!(navigator.sendBeacon && navigator.sendBeacon(API, body))) fetch(API, { method: 'POST', body: body, keepalive: true }).catch(function () {});
  }
  function start() {
    if (d.visibilityState === 'hidden') return d.addEventListener('visibilitychange', start, { once: true });
    send('view');
  }
  start();
  addEventListener('pageshow', function (e) { if (e.persisted) send('view'); });
  function words(e) { return (e.getAttribute('aria-label') || (e.querySelector('h2, h3') || e).innerText || (e.querySelector('img') || {}).alt || '').replace(/\s+/g, ' ').trim().slice(0, 100); }
  function place(e) {                                  // where on the page: menu, bottom bar, footer or the heading above
    if (e.closest('.mbar')) return 'bar';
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
    if (!a || (e.type === 'auxclick' && e.button !== 1)) return;
    var link = a.tagName === 'A', target = '';
    if (link) target = a.host === location.host ? a.pathname + a.hash : a.host ? a.host + a.pathname : a.protocol + a.pathname;   // no query strings
    send(link && a.hostname === 'wa.me' ? 'wa' : link && a.hostname === 't.me' ? 'tg' : a.dataset.out === 'school_reviews' ? 'rev' : 'click',
      { target: target.slice(0, 200), label: words(a), place: place(a) });
  }
  d.addEventListener('click', tap, true); d.addEventListener('auxclick', tap, true);
})();
