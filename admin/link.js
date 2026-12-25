// Link from the CMS to the statistics page; also stops counting the owner's own visits in this browser
(function () {
  function user() { try { return (JSON.parse(localStorage.getItem('sveltia-cms.user')) || {}).token; } catch (e) { return ''; } }
  var a = document.createElement('a');
  a.href = '/admin/stats/'; a.textContent = 'Статистика';
  a.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;background:#c3121f;color:#fff;font:600 15px/1 system-ui,sans-serif;padding:13px 18px;border-radius:999px;text-decoration:none';
  function check() {
    var on = !!user();
    if (on) localStorage.setItem('noCount', '1');
    if (on && !a.isConnected) document.body.append(a); else if (!on && a.isConnected) a.remove();
  }
  check(); setInterval(check, 1500);
})();
