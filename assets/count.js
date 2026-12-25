// BaliLocal's own visit counter: page views and WhatsApp / Telegram taps go to our Worker (_stats/worker.js).
// Random visitor number in localStorage, no cookies, no personal data. The owner's browsers are skipped (/admin/ sets noCount).
(function () {
  var API = 'https://api.gobalilocal.com/v', d = document, s;
  if (location.hostname !== 'gobalilocal.com' || navigator.webdriver) return;
  function rnd() { return Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function off() { try { return localStorage.getItem('noCount') === '1'; } catch (e) { return false; } }
  function visit() {                                   // a new visit starts after 30 quiet minutes; its source stays with it
    var now = Date.now();
    s = read('blVisit') || s;
    if (!s || !s.uid || now - s.t > 18e5) {
      var ref = '';
      // blRef: the outside referrer, saved by the language redirect in <head>, which would otherwise hide it
      try { var r = sessionStorage.getItem('blRef') || d.referrer; ref = r ? new URL(r).hostname : ''; } catch (e) {}
      if (/(^|\.)gobalilocal\.com$/.test(ref)) ref = '';
      s = { uid: (s && s.uid) || rnd(), sid: rnd(), ref: ref, utm: (new URLSearchParams(location.search).get('utm_source') || '').slice(0, 60) };
    }
    try { sessionStorage.removeItem('blRef'); } catch (e) {}
    s.t = now; save('blVisit', s);
  }
  function send(kind) {
    if (off()) return;
    visit();
    var body = JSON.stringify({ kind: kind, uid: s.uid, sid: s.sid, ref: s.ref, utm: s.utm, path: location.pathname });
    if (!(navigator.sendBeacon && navigator.sendBeacon(API, body))) fetch(API, { method: 'POST', body: body, keepalive: true }).catch(function () {});
  }
  function start() {
    if (d.visibilityState === 'hidden') return d.addEventListener('visibilitychange', start, { once: true });
    send('view');
  }
  start();
  addEventListener('pageshow', function (e) { if (e.persisted) send('view'); });
  function tap(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (e.type === 'auxclick' && e.button !== 1)) return;
    if (a.hostname === 'wa.me') send('wa'); else if (a.hostname === 't.me') send('tg');
  }
  d.addEventListener('click', tap, true); d.addEventListener('auxclick', tap, true);
})();
