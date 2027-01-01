// Licence page, variant based on Open UI references (see _build/open-ui.md).
// Takes every text, price and link from the page itself, so it works in all languages.
window.openUI = function (main, bar) {
  var q = function (s, r) { return (r || main).querySelector(s) }, qa = function (s, r) { return [].slice.call((r || main).querySelectorAll(s)) };
  var el = function (t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e };
  var plansBox = q('.plans'), steps = q('.proc .steps');
  if (!plansBox || !steps) return;
  main.classList.add('ou-on');

  // 1. One price card with a switch
  var plans = qa('.plan', plansBox).map(function (p) {
    return { name: q('h3', p).textContent, note: q('.note', p).textContent, amt: q('.amt', p), usd: q('.amt [data-idr]', p), btns: q('.btns', p) };
  });
  var card = el('div', 'ou-price card')  /* .card: clicks are counted as price_card, see site.js */, seg = el('fieldset', 'ou-seg', '<i></i>');
  seg.style.setProperty('--n', plans.length);
  seg.setAttribute('aria-label', q('#price h2, [data-id=price] h2').textContent);
  var sum = el('div', 'ou-sum'), note = el('p', 'ou-note'), facts = el('ul', 'ou-facts'), btns = el('div', 'btns');
  sum.setAttribute('aria-live', 'polite');
  var asideLists = qa('.aside ul');
  if (asideLists[1]) facts.innerHTML = asideLists[1].innerHTML;
  var pick = el('div', 'ou-pick');
  function choose(i) {
    var p = plans[i];
    seg.style.setProperty('--i', i);
    sum.innerHTML = ''; note.textContent = p.note;
    var num = el('span', 'ou-swap'); num.appendChild(document.createTextNode(p.amt.firstChild.textContent)); num.appendChild(el('small', '', 'IDR'));
    sum.appendChild(num); if (p.usd) sum.appendChild(p.usd);  // the node itself, so that the live rate in site.js still reaches it
    btns.innerHTML = p.btns.innerHTML;
    pick.textContent = p.name; pick.insertBefore(el('b', '', p.amt.firstChild.textContent + ' IDR'), null);
    if (bar) ['whatsapp', 'telegram'].forEach(function (c) {
      var to = q('[data-contact=' + c + ']', bar), from = q('[data-contact=' + c + ']', p.btns);
      if (to && from) { to.href = from.href; to.dataset.plan = from.dataset.plan }
    });
  }
  plans.forEach(function (p, i) {
    var l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'ou-plan'; r.checked = !i;
    r.addEventListener('change', function () { choose(i) });
    l.appendChild(r); l.appendChild(document.createTextNode(p.name)); seg.appendChild(l);
  });
  [seg, sum, note, facts, btns].forEach(function (x) { card.appendChild(x) });
  plansBox.replaceWith(card);
  if (bar) { bar.classList.add('ou'); bar.insertBefore(pick, bar.firstChild) }
  choose(0);

  // 2. Small print under the price: first and school paragraphs stay, the fee folds
  var small = qa('.incl', card.parentNode);
  if (small.length) {
    var box = el('div', 'ou-more'); card.after(box);
    small.forEach(function (p) { box.appendChild(p) });
    if (small[1]) {
      var FEE = { ru: 'Сколько из этого госпошлина', uk: 'Скільки з цього державне мито', en: 'How much of it is the government fee', id: 'Berapa biaya resmi negaranya', tr: 'Bunun ne kadarı devlet harcı', zh: '其中官方规费是多少' };
      var d = el('details'), s = el('summary'); s.textContent = FEE[document.documentElement.lang] || FEE.en;
      var list = el('div', 'faq ou-list'), a = el('div', 'a'); small[1].before(list);
      a.appendChild(small[1]); d.appendChild(s); d.appendChild(a); list.appendChild(d);
      list.style.marginBottom = '12px';
    }
  }

  // 3. Steps on one line
  steps.classList.add('ou-path');
  var li = qa('li', steps), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw() {
    var box = steps.getBoundingClientRect(); if (!box.height) return;
    var len = li[li.length - 1].getBoundingClientRect().top - li[0].getBoundingClientRect().top;
    var tip = still ? 1e9 : innerHeight * .62 - box.top - 34, p = Math.max(0, Math.min(1, tip / len));
    steps.style.setProperty('--len', len + 'px'); steps.style.setProperty('--p', p);
    li.forEach(function (x) { x.classList.toggle('on', x.offsetTop - li[0].offsetTop <= p * len + 1 && tip > 0) });
  }

  // 4. Questions as lists; the long one shows six first
  var MORE = { ru: 'Показать все вопросы', uk: 'Показати всі питання', en: 'Show all questions', id: 'Tampilkan semua pertanyaan', tr: 'Tüm soruları göster', zh: '显示全部问题' };
  qa('.faq').forEach(function (f) {
    if (f.classList.contains('ou-list')) return;
    f.classList.add('ou-list');
    var n = qa('details', f).length;
    if (n < 9) { f.classList.add('all'); return }
    var b = el('button', 'ou-all'); b.type = 'button';
    b.textContent = (MORE[document.documentElement.lang] || MORE.en) + ' (' + n + ')';
    b.addEventListener('click', function () { f.classList.add('all'); b.remove(); qa('summary', f)[6].focus({ preventScroll: true }) });
    f.appendChild(b);
  });

  // 5. Bottom bar hides while the same buttons are on screen
  var spots = [btns, q('.cta-block .btns')].filter(Boolean);
  function near() {
    if (bar) bar.classList.toggle('near', spots.some(function (s) { var r = s.getBoundingClientRect(); return r.height && r.top < innerHeight - 20 && r.bottom > 60 }));
  }
  var upd = function () { draw(); near() };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  return upd;
};
if (document.currentScript && document.currentScript.hasAttribute('data-auto')) openUI(document.querySelector('main'), document.querySelector('.mbar'));
