// Visit statistics: the visitor's choice. localStorage blStats = "yes" | "no"; nothing stored = not asked or not answered.
// People in Europe are asked (switched on by data-ask, setting ask_europe in data/stats.json); everybody can change their mind with the button in the footer ([data-stats-choice]).
// "Do not track" and Global Privacy Control in the browser count as "no" until the visitor says "yes" here.
(function () {
  var d = document, w = window, KEY = 'blStats', bar;
  var T = {
    en: ['May we count your visit? Besides our own counter we use Google Analytics, Yandex Metrica and Microsoft Clarity to see which pages help.', 'Yes', 'No', 'Details'],
    ru: ['Можно учесть ваш визит в статистике? Кроме нашего счётчика её ведут Google Analytics, Яндекс Метрика и Microsoft Clarity. Так мы видим, какие страницы полезны.', 'Да', 'Нет', 'Подробнее'],
    uk: ['Можна врахувати ваш візит у статистиці? Крім нашого лічильника її ведуть Google Analytics, Яндекс Метрика та Microsoft Clarity. Так ми бачимо, які сторінки корисні.', 'Так', 'Ні', 'Докладніше'],
    id: ['Bolehkah kunjungan Anda kami hitung? Selain penghitung sendiri, kami memakai Google Analytics, Yandex Metrica dan Microsoft Clarity untuk tahu halaman mana yang berguna.', 'Ya', 'Tidak', 'Rincian'],
    tr: ['Ziyaretinizi sayabilir miyiz? Hangi sayfaların işe yaradığını kendi sayacımızın yanı sıra Google Analytics, Yandex Metrica ve Microsoft Clarity ile görüyoruz.', 'Evet', 'Hayır', 'Ayrıntılar'],
    zh: ['可以统计你的这次访问吗？除了自己的计数器，我们还用 Google Analytics、Yandex Metrica 和 Microsoft Clarity 了解哪些页面有用。', '可以', '不要', '详情']
  };
  var lang = T[d.documentElement.lang] ? d.documentElement.lang : 'en', t = T[lang];
  function get() {
    var v = ''; try { v = localStorage.getItem(KEY) || ''; } catch (e) {}
    return v || (navigator.globalPrivacyControl || navigator.doNotTrack === '1' ? 'no' : '');
  }
  var europe = false; try { europe = d.currentScript.hasAttribute('data-ask') && /^Europe\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) {}
  w.blChoice = { get: get, europe: europe };

  function set(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    bar.remove(); bar = null;
    if (v === 'yes') { if (w.blLoad) w.blLoad(); d.dispatchEvent(new Event('blchoice')); return; }
    ['blVisit', 'blQueue'].forEach(function (k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} });
    d.cookie.split(';').forEach(function (c) {        // cookies of Google Analytics, Clarity and Yandex Metrica
      var n = c.split('=')[0].trim();
      if (/^(_ga|_gid|_gat|_clck|_clsk|_ym)/.test(n)) ['', ';domain=.' + location.hostname].forEach(function (x) { d.cookie = n + '=;path=/;max-age=0' + x; });
    });
    d.dispatchEvent(new Event('blchoice'));
    if (w.gtag || w.clarity || w.ym) location.reload();   // the only sure way to stop them on this page
  }
  function show() {
    if (bar) return;
    bar = d.createElement('div'); bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', t[0]);
    bar.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:60;box-sizing:border-box;width:min(420px,calc(100% - 24px));background:#17130f;color:#fff;border-radius:14px;padding:14px 16px;font:400 15px/1.45 Onest,system-ui,sans-serif';
    var p = d.createElement('p'); p.style.margin = '0 0 10px'; p.textContent = t[0] + ' ';
    var a = d.createElement('a'); a.href = (lang === 'en' ? '' : '/' + lang) + '/privacy/'; a.textContent = t[3]; a.style.cssText = 'color:#fff;text-decoration:underline';
    p.appendChild(a); bar.appendChild(p);
    [['yes', t[1]], ['no', t[2]]].forEach(function (x) {
      var b = d.createElement('button'); b.type = 'button'; b.textContent = x[1];
      b.style.cssText = 'font:600 15px/1 Onest,system-ui,sans-serif;min-height:44px;min-width:96px;margin-right:8px;border:1px solid #fff;border-radius:999px;background:#fff;color:#17130f;cursor:pointer';
      b.addEventListener('click', function () { set(x[0]); });
      bar.appendChild(b);
    });
    bar.dataset.statsBar = ''; d.body.appendChild(bar);
  }
  d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-stats-choice]')) show(); });
  var owner = false; try { owner = localStorage.getItem('noCount') === '1'; } catch (e) {}
  if (europe && !get() && !owner && !navigator.webdriver) show();
})();
