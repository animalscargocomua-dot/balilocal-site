// Sign-in help before the owner is in; after that, a link from the CMS to the statistics page; also stops counting the owner's own visits in this browser
(function () {
  function user() { try { return (JSON.parse(localStorage.getItem('sveltia-cms.user')) || {}).token; } catch (e) { return ''; } }
  var a = document.createElement('a');
  a.href = '/admin/stats/'; a.textContent = 'Статистика';
  a.style.cssText = 'position:fixed;right:16px;bottom:72px;z-index:9999;background:#c3121f;color:#fff;font:600 15px/1 system-ui,sans-serif;padding:13px 18px;border-radius:999px;text-decoration:none';
  var help = document.createElement('div');
  help.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);box-sizing:border-box;width:min(520px,calc(100% - 24px));z-index:9998;background:#fffaf2;color:#17130f;border:1px solid #ddd1bf;border-radius:14px;padding:14px 18px;font:400 15px/1.45 system-ui,sans-serif';
  help.innerHTML = '<b>Как войти (один раз в каждом браузере)</b><ol style="margin:6px 0 0;padding-left:20px">' +
    '<li><a style="color:#a10f1a" target="_blank" rel="noopener" href="https://github.com/settings/tokens/new?description=BaliLocal&amp;scopes=public_repo">Откройте GitHub</a>, в поле Expiration выберите срок, внизу нажмите зелёную кнопку Generate token.</li>' +
    '<li>Скопируйте появившийся ключ. Никому его не отправляйте.</li>' +
    '<li>Здесь нажмите кнопку под логотипом и вставьте ключ.</li></ol>';
  function check() {
    var on = !!user();
    if (on) localStorage.setItem('noCount', '1');
    if (!on && !help.isConnected) document.body.append(help); else if (on && help.isConnected) help.remove();
    if (on && !a.isConnected) document.body.append(a); else if (!on && a.isConnected) a.remove();
  }
  check(); setInterval(check, 1500);
})();
