{
  // UI labels that are not content (content lives in data/*.json, edited in /admin)
  const T = {
    ru: { prices: 'Цены', how: 'Как это работает', faq: 'Вопросы', book: 'Записаться', services: 'Услуги',
      write: 'Написать в Telegram', seePrices: 'Смотреть цены', claim: 'Занять место', choose: 'Выбрать',
      pricesTitle: 'Цены без скрытых платежей', docs: 'Что нужно от вас', who: 'Кому подходит',
      faqTitle: 'Частые вопросы', from: 'от', more: 'Подробнее', save: 'Экономия',
      name: 'Имя', contact: 'Telegram или WhatsApp', service: 'Услуга', option: 'Вариант', date: 'Желаемая дата',
      comment: 'Комментарий', send: 'Отправить заявку', copy: 'Скопировать', copied: 'Скопировано',
      openTg: 'Открыть Telegram', needName: 'Укажите имя и контакт.',
      sendTg: 'Скопируйте текст и отправьте нам в Telegram, ответим в течение 15 минут.',
      noTg: 'Скопируйте текст. Контакт для отправки скоро появится на сайте.',
      copyFail: 'Выделите текст и скопируйте вручную.', loading: 'Загрузка…', fail: 'Не удалось загрузить данные. Обновите страницу.',
      allServices: 'Все услуги', ourServices: 'Наши услуги', best: 'Выгоднее' },
    en: { prices: 'Prices', how: 'How it works', faq: 'FAQ', book: 'Book', services: 'Services',
      write: 'Message on Telegram', seePrices: 'See prices', claim: 'Claim a spot', choose: 'Choose',
      pricesTitle: 'Prices with no hidden fees', docs: 'What we need from you', who: "Who it's for",
      faqTitle: 'FAQ', from: 'from', more: 'Details', save: 'Save',
      name: 'Name', contact: 'Telegram or WhatsApp', service: 'Service', option: 'Option', date: 'Preferred date',
      comment: 'Comment', send: 'Send request', copy: 'Copy', copied: 'Copied',
      openTg: 'Open Telegram', needName: 'Please add your name and contact.',
      sendTg: 'Copy the text and send it to us on Telegram, we reply within 15 minutes.',
      noTg: 'Copy the text. Our contact will appear here soon.',
      copyFail: 'Select the text and copy it manually.', loading: 'Loading…', fail: "Couldn't load data. Please refresh.",
      allServices: 'All services', ourServices: 'Our services', best: 'Best value' }
  };

  const ICONS = {
    scooter: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="16" cy="46" r="9" fill="#1b1b1b"/><circle cx="50" cy="46" r="9" fill="#1b1b1b"/><path d="M14 42c3-12 12-18 26-18h6l8 18H42c-2-6-6-9-12-9H24c-6 0-9 4-10 9z" fill="#ff5a4e"/><path d="M46 24l-6-14h6" stroke="#0b6b70" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    car: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 40l6-14c1-3 4-5 7-5h22c3 0 6 2 7 5l6 14v8H8z" fill="#0b6b70"/><path d="M18 28l3-6h22l3 6z" fill="#9ed8dc"/><circle cx="19" cy="48" r="6" fill="#1b1b1b"/><circle cx="45" cy="48" r="6" fill="#1b1b1b"/></svg>',
    document: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 6h24l10 10v42H16z" fill="#fff4d6" stroke="#0b6b70" stroke-width="3"/><path d="M22 26h20M22 34h20M22 42h12" stroke="#0b6b70" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="48" r="8" fill="#ff5a4e"/></svg>',
    passport: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="6" width="36" height="52" rx="5" fill="#0b6b70"/><circle cx="32" cy="28" r="9" fill="none" stroke="#ffc53d" stroke-width="3"/><path d="M22 46h20" stroke="#ffc53d" stroke-width="3" stroke-linecap="round"/></svg>',
    home: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 30L32 10l24 20v26H8z" fill="#ffc53d"/><path d="M4 32L32 8l28 24" stroke="#ff5a4e" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="18" fill="#0b6b70"/></svg>'
  };

  const $ = i => document.getElementById(i);
  const root = document.documentElement;
  const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => Number(n || 0).toLocaleString(root.dataset.lang === 'en' ? 'en-US' : 'ru-RU').replace(/\u00a0/g, ' ');
  const tgName = v => String(v || '').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '');

  let SITE = null, SERV = null;
  let lang = 'ru';
  try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ru' } catch (x) {}

  const pick = (data) => data?.[lang] || data?.ru || {};
  const t = k => T[lang][k];

  function render() {
    root.lang = lang; root.dataset.lang = lang;
    $('l-ru').setAttribute('aria-pressed', lang === 'ru');
    $('l-en').setAttribute('aria-pressed', lang === 'en');
    const site = pick(SITE);
    const list = (pick(SERV).services || []).filter(s => s.active !== false);
    const id = new URLSearchParams(location.search).get('s');
    const svc = list.find(s => s.id === id) || (list.length === 1 ? list[0] : null);
    const tg = tgName(site.telegram);
    const tgUrl = tg ? 'https://t.me/' + tg : '';
    const wa = String(site.whatsapp || '').replace(/\D/g, '');

    $('logo').innerHTML = e(site.brand || 'BaliSIM').replace(/SIM$/, '<b>SIM</b>');
    $('f1').textContent = site.brand || 'BaliSIM';
    $('f2').textContent = site.footer || '';
    const navItems = svc
      ? [['#price', t('prices')], ['#how', t('how')], ['#faq', t('faq')], ['#form', t('book')]]
      : [['#services', t('services')], ['#form', t('book')]];
    if (svc && list.length > 1) navItems.unshift(['./', t('allServices')]);
    $('links').innerHTML = navItems.map(([h, l]) => `<a href="${h}">${e(l)}</a>`).join('');
    const ctaHref = tgUrl || '#form';
    $('cta').innerHTML = `<a class="btn p" href="${e(ctaHref)}">${e(t('write'))}</a>` +
      (wa ? `<a class="btn s" href="https://wa.me/${wa}">WhatsApp</a>` : '') +
      `<a class="btn s" href="${svc ? '#price' : '#services'}">${e(svc ? t('seePrices') : t('ourServices'))}</a>`;

    if (svc) {
      document.title = (svc.title || '') + ' — ' + (site.brand || 'BaliSIM');
      $('tags').innerHTML = (svc.plans || []).map(p => `<li>${e(p.name)}${p.note ? ' — ' + e(p.note) : ''}</li>`).join('');
      $('h1').textContent = svc.tagline || svc.title || '';
      $('lead').textContent = svc.summary || '';
      $('main').innerHTML = serviceHTML(svc) + formHTML(list, svc);
    } else {
      document.title = (site.brand || 'BaliSIM') + ' — ' + (lang === 'ru' ? 'услуги на Бали' : 'services in Bali');
      $('tags').innerHTML = list.map(s => `<li>${e(s.title)}</li>`).join('');
      $('h1').textContent = site.hero_title || '';
      $('lead').textContent = site.hero_text || '';
      $('main').innerHTML = homeHTML(list) + formHTML(list, null);
    }
    bindForm(list, tgUrl);
  }

  function homeHTML(list) {
    return `<section class="band" id="services"><div class="in"><h2>${e(t('ourServices'))}</h2><div class="grid">` +
      list.map(s => `<a class="svc" href="?s=${encodeURIComponent(s.id)}">${ICONS[s.icon] || ICONS.document}<h3>${e(s.title)}</h3><span class="note">${e(s.tagline)}</span>` +
        (s.price_from ? `<span class="from">${e(t('from'))} ${money(s.price_from)} IDR</span>` : '') + `</a>`).join('') +
      `</div></div></section>`;
  }

  function serviceHTML(s) {
    const plans = s.plans || [];
    let h = '';
    if (s.promo) h += `<section class="offer band"><div class="in"><strong>${e(s.promo)}</strong><a class="btn p" href="#form">${e(t('claim'))}</a></div></section>`;
    if (plans.length) h += `<section class="band" id="price"><div class="in"><h2>${e(t('pricesTitle'))}</h2><div class="grid">` +
      plans.map((p, i) => `<div class="price${p.highlight ? ' hot' : ''}">` +
        (p.highlight ? `<span class="badge">${e(t('best'))}</span>` : '') +
        `<h3>${e(p.name)}</h3><span class="note">${e(p.note)}</span><div class="n">${money(p.price)} <small>IDR</small></div>` +
        (p.old_price > p.price ? `<span class="old">${e(t('save'))} ${money(p.old_price - p.price)} IDR</span>` : '') +
        `<ul>${(p.features || []).map(f => `<li>${e(f)}</li>`).join('')}</ul>` +
        `<a class="btn ${p.highlight ? 'p' : 's'}" href="#form" data-plan="${i}">${e(t('choose'))}</a></div>`).join('') +
      `</div></div></section>`;
    if ((s.steps || []).length) h += `<section class="band" id="how" style="padding-top:0"><div class="in"><h2>${e(t('how'))}</h2><ol class="steps">` +
      s.steps.map(x => `<li><h3>${e(x.title)}</h3><p>${e(x.text)}</p></li>`).join('') + `</ol></div></section>`;
    if ((s.documents || []).length || (s.eligibility || []).length) h += `<section class="band" style="padding-top:0"><div class="in two"><div>` +
      ((s.documents || []).length ? `<h2>${e(t('docs'))}</h2><ul class="check">${s.documents.map(d => `<li>${e(d)}</li>`).join('')}</ul>` : '') +
      `</div><div>` + ((s.eligibility || []).length ? `<div class="who"><h3>${e(t('who'))}</h3>` +
        s.eligibility.map(x => `<div class="row"><span class="dot ${['ok', 'check', 'no'].includes(x.level) ? x.level : 'check'}"></span><div><b>${e(x.title)}</b> — ${e(x.text)}</div></div>`).join('') + `</div>` : '') +
      `</div></div></section>`;
    if ((s.why || []).length) h += `<section class="band fine"><div class="in"><h2>${e(s.why_title)}</h2><div class="grid">` +
      s.why.map(w => `<div><div class="big">${e(w.big)}</div><p>${e(w.text)}</p></div>`).join('') + `</div>` +
      (s.why_note ? `<p class="note">${e(s.why_note)}</p>` : '') + `</div></section>`;
    if ((s.faq || []).length) h += `<section class="band" id="faq"><div class="in"><h2>${e(t('faqTitle'))}</h2>` +
      s.faq.map(f => `<details><summary>${e(f.q)}</summary><p>${e(f.a)}</p></details>`).join('') + `</div></section>`;
    return h;
  }

  function formHTML(list, svc) {
    return `<section class="band" id="form" style="padding-top:0"><div class="in" style="max-width:720px"><h2>${e(t('book'))}</h2>
      <form id="f" novalidate>
        <label for="nm">${e(t('name'))}<input id="nm" autocomplete="name"></label>
        <label for="ct">${e(t('contact'))}<input id="ct" placeholder="@username / +62…"></label>
        <label for="sv">${e(t('service'))}<select id="sv">${list.map(s => `<option value="${e(s.id)}"${svc && svc.id === s.id ? ' selected' : ''}>${e(s.title)}</option>`).join('')}</select></label>
        <label for="pl">${e(t('option'))}<select id="pl"></select></label>
        <label for="dt">${e(t('date'))}<input id="dt" type="date"></label>
        <label for="cm">${e(t('comment'))}<textarea id="cm" rows="2"></textarea></label>
        <button class="btn p" type="submit">${e(t('send'))}</button>
        <div class="out" id="out" aria-live="polite"><pre id="msg"></pre>
          <div class="cta"><button class="btn s" type="button" id="cp">${e(t('copy'))}</button><a class="btn p" id="go" href="#form">${e(t('openTg'))}</a></div>
          <p class="note" id="hint" style="margin:10px 0 0"></p></div>
      </form></div></section>`;
  }

  // keep typed values across language switches
  const kept = {};
  function bindForm(list, tgUrl) {
    const fill = () => {
      const s = list.find(x => x.id === $('sv').value) || list[0];
      $('pl').innerHTML = (s?.plans || []).map((p, i) => `<option value="${i}">${e(p.name)} — ${money(p.price)} IDR</option>`).join('');
      $('pl').closest('label').style.display = (s?.plans || []).length ? '' : 'none';
    };
    for (const k of ['nm', 'ct', 'dt', 'cm', 'sv']) if (kept[k] != null && $(k)) $(k).value = kept[k];
    fill();
    if (kept.pl != null) $('pl').value = kept.pl;
    $('f').addEventListener('input', ev => { if (ev.target.id) kept[ev.target.id] = ev.target.value });
    $('sv').addEventListener('change', () => { fill(); kept.pl = $('pl').value });
    document.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => { $('pl').value = b.dataset.plan; kept.pl = b.dataset.plan }));
    $('go').href = tgUrl || '#form';
    $('f').addEventListener('submit', ev => {
      ev.preventDefault();
      $('out').classList.add('on');
      if (!$('nm').value.trim() || !$('ct').value.trim()) { $('msg').textContent = ''; $('hint').textContent = t('needName'); $('go').style.display = 'none'; return; }
      const s = list.find(x => x.id === $('sv').value);
      const p = s?.plans?.[$('pl').value];
      $('msg').textContent = [
        lang === 'ru' ? 'Заявка с сайта' : 'Website request',
        t('name') + ': ' + $('nm').value.trim(),
        t('contact') + ': ' + $('ct').value.trim(),
        t('service') + ': ' + (s?.title || ''),
        p ? t('option') + ': ' + p.name + ' (' + money(p.price) + ' IDR)' : '',
        $('dt').value ? t('date') + ': ' + $('dt').value : '',
        $('cm').value.trim() ? t('comment') + ': ' + $('cm').value.trim() : ''
      ].filter(Boolean).join('\n');
      $('hint').textContent = tgUrl ? t('sendTg') : t('noTg');
      $('go').style.display = tgUrl ? '' : 'none';
    });
    $('cp').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('msg').textContent); $('cp').textContent = t('copied') }
      catch (x) { $('hint').textContent = t('copyFail') }
    });
  }

  const setLang = l => { lang = l; try { localStorage.setItem('lang', l) } catch (x) {} ; if (SITE) render() };
  $('l-ru').addEventListener('click', () => setLang('ru'));
  $('l-en').addEventListener('click', () => setLang('en'));

  const get = p => fetch(p, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(p); return r.json() });
  Promise.all([get('data/site.json'), get('data/services.json')])
    .then(([a, b]) => { SITE = a; SERV = b; render() })
    .catch(() => { const l = $('load'); if (l) l.textContent = T[lang].fail });
}
