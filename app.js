{
  // UI labels that are not content (content lives in data/*.json, edited in /admin)
  const T = {
    ru: { prices: 'Цены', how: 'Как проходит день', faq: 'Вопросы', book: 'Записаться', services: 'Услуги',
      write: 'Написать в Telegram', seePrices: 'Смотреть цены', claim: 'Занять место', choose: 'Выбрать',
      pricesTitle: 'Сколько стоит', included: 'В цену уже входят госпошлина, медосмотр, психотест и наше сопровождение в полиции. Больше ничего доплачивать не нужно. Для сравнения: в агентствах на Бали те же права обычно стоят от 1,8 до 2,6 млн рупий.', howSub: 'Обычно всё укладывается в одно утро. Вот как оно проходит.', formTitle: 'Оставьте заявку', formSub: 'Напишите, какая у вас виза и что нужно. Ответим, подойдёт ли вам, и предложим ближайший день.', visa: 'Ваша виза', docs: 'Что понадобится', who: 'Кому подойдёт',
      faqTitle: 'Что обычно спрашивают', from: 'от', more: 'Подробнее', save: 'Экономия',
      name: 'Имя', contact: 'Telegram или WhatsApp', service: 'Услуга', option: 'Вариант', date: 'Желаемая дата',
      comment: 'Комментарий', send: 'Отправить заявку', copy: 'Скопировать', copied: 'Скопировано',
      openTg: 'Открыть Telegram', needName: 'Укажите имя и контакт.',
      sendTg: 'Скопируйте текст и отправьте нам в Telegram, ответим в течение 15 минут.',
      noTg: 'Скопируйте текст. Контакт для отправки скоро появится на сайте.',
      copyFail: 'Выделите текст и скопируйте вручную.', loading: 'Загрузка…', fail: 'Не удалось загрузить данные. Обновите страницу.',
      allServices: 'Все услуги', ourServices: 'Наши услуги', best: 'выгоднее' },
    en: { prices: 'Prices', how: 'How the day goes', faq: 'FAQ', book: 'Book', services: 'Services',
      write: 'Message on Telegram', seePrices: 'See prices', claim: 'Claim a spot', choose: 'Choose',
      pricesTitle: 'What it costs', included: 'The price already includes the government fee, medical check, psych test and our escort at the police office. Nothing else to pay. For comparison, agencies in Bali usually charge IDR 1.8–2.6 million for the same licence.', howSub: 'It usually fits into one morning. Here is how it goes.', formTitle: 'Send a request', formSub: "Tell us your visa and what you need. We'll say if you're eligible and offer the nearest day.", visa: 'Your visa', docs: 'What we need from you', who: "Who it's for",
      faqTitle: 'What people usually ask', from: 'from', more: 'Details', save: 'Save',
      name: 'Name', contact: 'Telegram or WhatsApp', service: 'Service', option: 'Option', date: 'Preferred date',
      comment: 'Comment', send: 'Send request', copy: 'Copy', copied: 'Copied',
      openTg: 'Open Telegram', needName: 'Please add your name and contact.',
      sendTg: 'Copy the text and send it to us on Telegram, we reply within 15 minutes.',
      noTg: 'Copy the text. Our contact will appear here soon.',
      copyFail: 'Select the text and copy it manually.', loading: 'Loading…', fail: "Couldn't load data. Please refresh.",
      allServices: 'All services', ourServices: 'Our services', best: 'best value' }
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

  const TG_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.2-8.3c.4-.4-.1-.6-.6-.2L6.1 13.4 1.2 11.9c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.7z"/></svg>';
  const yearsWord = n => lang === 'en' ? (n + ' years') : (n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'год' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'года' : 'лет'));
  const cardHTML = $('visual').innerHTML;
  const guidesRU = document.querySelector('#guides .guides').innerHTML;
  const guidesEN = '<a class="svc" href="guides/bali-driving-licence-tourist.html"><h3>Bali driving licence on a tourist visa</h3><span class="note">Yes, you can. Here is how</span></a><a class="svc" href="guides/indonesian-licence-asean.html"><h3>Where the Indonesian licence is valid</h3><span class="note">Thailand, Vietnam and 7 more countries</span></a>';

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
    $('f1').textContent = '© ' + new Date().getFullYear() + ' ' + (site.brand || 'BaliSIM');
    $('f2').textContent = site.footer || '';
    $('navtg').href = tgUrl || '#form'; $('fab').href = tgUrl || '#form';
    $('gh').textContent = lang === 'ru' ? 'Полезно знать' : 'Good to know';
    document.querySelector('#guides .guides').innerHTML = lang === 'ru' ? guidesRU : guidesEN;
    const navItems = svc
      ? [['#price', t('prices')], ['#how', t('how')], ['#faq', t('faq')], [lang === 'ru' ? 'guides/' : 'guides/index-en.html', lang === 'ru' ? 'Статьи' : 'Guides']]
      : [['#services', t('services')], ['#form', t('book')]];
    if (svc && list.length > 1) navItems.unshift(['./', t('allServices')]);
    $('links').innerHTML = navItems.map(([h, l]) => `<a href="${h}">${e(l)}</a>`).join('');
    $('cta').innerHTML = `<a class="btn p" href="${e(tgUrl || '#form')}">${TG_ICON}${e(t('write'))}</a>` +
      (wa ? `<a class="btn s" href="https://wa.me/${wa}">WhatsApp</a>` : `<a class="btn s" href="${svc ? '#price' : '#services'}">${e(svc ? t('seePrices') : t('ourServices'))}</a>`);

    const img = (svc && svc.image) || site.hero_image;
    if (img && /^(https:\/\/|\/|assets\/)/.test(img)) { $('visual').innerHTML = ''; const im = new Image(); im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; im.src = img; im.alt = svc?.title || site.brand || ''; $('visual').append(im) }
    else if (!$('visual').querySelector('.lic')) $('visual').innerHTML = cardHTML;

    const years = Number(site.years) || 0;
    const facts = [];
    if (years) facts.push((lang === 'ru' ? 'Работаем ' : 'In business for ') + yearsWord(years));
    if (svc) {
      document.title = (svc.tagline || svc.title || '') + ' — ' + (site.brand || 'BaliSIM');
      const min = Math.min(...(svc.plans || []).map(p => p.price).filter(Boolean));
      if (isFinite(min)) facts.push(t('from') + ' ' + money(min) + ' IDR');
      facts.push(lang === 'ru' ? 'Права на 5 лет' : 'Valid for 5 years');
      $('h1').textContent = svc.tagline || svc.title || '';
      $('lead').textContent = svc.summary || '';
      $('rest').innerHTML = serviceHTML(svc) + formHTML(list, svc, site);
    } else {
      document.title = (site.brand || 'BaliSIM') + ' — ' + (lang === 'ru' ? 'документы на Бали' : 'paperwork in Bali');
      $('h1').textContent = site.hero_title || '';
      $('lead').textContent = site.hero_text || '';
      $('rest').innerHTML = homeHTML(list) + formHTML(list, null, site);
    }
    facts.push(lang === 'ru' ? 'Говорим по-русски и по-английски' : 'We speak Russian and English');
    $('facts').innerHTML = facts.map(f => `<li>${e(f)}</li>`).join('');
    bindForm(list, tgUrl);
  }

  function homeHTML(list) {
    return `<section class="band soft" id="services"><div class="in"><h2>${e(t('ourServices'))}</h2><div class="svcs">` +
      list.map(s => `<a class="svc" href="?s=${encodeURIComponent(s.id)}"><h3>${e(s.title)}</h3><span class="note">${e(s.tagline)}</span>` +
        (s.price_from ? `<span class="from">${e(t('from'))} ${money(s.price_from)} IDR</span>` : '') + `</a>`).join('') +
      `</div></div></section>`;
  }

  function serviceHTML(s) {
    const plans = s.plans || [];
    let h = '';
    if (s.promo) h += `<section class="band redband" style="padding-block:28px"><div class="in"><strong style="font-size:22px">${e(s.promo)}</strong></div></section>`;
    if (plans.length) h += `<section class="band" id="price" style="padding-top:0"><div class="in"><h2>${e(t('pricesTitle'))}</h2><div class="prices">` +
      plans.map((p, i) => `<div class="row${p.highlight ? ' hot' : ''}"><div><h3 data-badge="${e(t('best'))}">${e(p.name)}</h3><span class="note">${e(p.note)}</span>` +
        ((p.features || []).length ? `<div class="small">${p.features.map(e).join(' · ')}</div>` : '') + `</div>` +
        `<div class="pr">${money(p.price)} <small>IDR</small>` + (p.old_price > p.price ? `<span class="old">${e(t('save'))} ${money(p.old_price - p.price)} IDR</span>` : '') + `</div>` +
        `<a class="btn ${p.highlight ? 'p' : 's'}" href="#form" data-plan="${i}">${e(t('choose'))}</a></div>`).join('') +
      `</div><p class="pnote">${e(t('included'))}</p></div></section>`;
    if ((s.steps || []).length) h += `<section class="band soft" id="how"><div class="in split"><div><h2>${e(t('how'))}</h2><p class="small" style="font-size:17px">${e(t('howSub'))}</p></div><ol class="steps">` +
      s.steps.map(x => `<li><h3>${e(x.title)}</h3><p>${e(x.text)}</p></li>`).join('') + `</ol></div></section>`;
    if ((s.documents || []).length || (s.eligibility || []).length) h += `<section class="band"><div class="in cols"><div>` +
      ((s.documents || []).length ? `<h2>${e(t('docs'))}</h2><ul class="list">${s.documents.map(d => `<li>${e(d)}</li>`).join('')}</ul>` : '') +
      `</div><div>` + ((s.eligibility || []).length ? `<h2>${e(t('who'))}</h2><ul class="list who">` +
        s.eligibility.map(x => `<li><span class="dot ${['ok', 'check', 'no'].includes(x.level) ? x.level : 'check'}"></span><div><b>${e(x.title)}</b> — ${e(x.text)}</div></li>`).join('') + `</ul>` : '') +
      `</div></div></section>`;
    if ((s.why || []).length) h += `<section class="band redband"><div class="in"><h2>${e(s.why_title)}</h2><div class="three">` +
      s.why.map(w => `<div><div class="big">${e(w.big)}</div><p>${e(w.text)}</p></div>`).join('') + `</div>` +
      (s.why_note ? `<p class="src">${e(s.why_note)}</p>` : '') + `</div></section>`;
    if ((s.abroad || []).length) h += `<section class="band soft"><div class="in split"><div><h2>${e(s.abroad_title)}</h2><p>${e(s.abroad_text)}</p></div><ul class="list abroad">` +
      s.abroad.map(c => `<li><b>${e(c.country)}</b>${c.note ? ` <span class="small">— ${e(c.note)}</span>` : ''}</li>`).join('') + `</ul></div></section>`;
    if ((s.reviews || []).length) h += `<section class="band" id="reviews"><div class="in"><h2>${e(lang === 'ru' ? 'Что говорят клиенты' : 'What clients say')}</h2><div class="guides">` +
      s.reviews.map(r => `<figure class="svc" style="margin:0">${r.photo && /^(https:\/\/|\/|assets\/)/.test(r.photo) ? `<img src="${e(r.photo)}" alt="" style="width:100%;border-radius:10px;aspect-ratio:4/3;object-fit:cover">` : ''}<blockquote style="margin:0">${e(r.text)}</blockquote><figcaption class="note">${e(r.name)}</figcaption></figure>`).join('') + `</div></div></section>`;
    if ((s.faq || []).length) h += `<section class="band" id="faq"><div class="in split"><h2>${e(t('faqTitle'))}</h2><div>` +
      s.faq.map(f => `<details><summary>${e(f.q)}</summary><p>${e(f.a)}</p></details>`).join('') + `</div></div></section>`;
    return h;
  }

  function formHTML(list, svc, site) {
    return `<section class="band soft" id="form"><div class="in split"><div><h2>${e(t('formTitle'))}</h2><p>${e(t('formSub'))}</p>` +
      (site.reply_note ? `<p class="small">${e(site.reply_note)}</p>` : '') + `</div>
      <form id="f" novalidate>
        <div class="frow"><label for="nm">${e(t('name'))}<input id="nm" autocomplete="name"></label>
        <label for="ct">${e(t('contact'))}<input id="ct" placeholder="@username / +62…"></label></div>
        <div class="frow"><label for="sv">${e(t('service'))}<select id="sv">${list.map(s => `<option value="${e(s.id)}"${svc && svc.id === s.id ? ' selected' : ''}>${e(s.title)}</option>`).join('')}</select></label>
        <label for="pl">${e(t('option'))}<select id="pl"></select></label></div>
        <div class="frow"><label for="vs">${e(t('visa'))}<input id="vs" placeholder="KITAS, KITAP…"></label>
        <label for="dt">${e(t('date'))}<input id="dt" type="date"></label></div>
        <label for="cm">${e(t('comment'))}<textarea id="cm" rows="2"></textarea></label>
        <div><button class="btn p" type="submit">${e(t('send'))}</button></div>
        <div class="out" id="out" aria-live="polite"><pre id="msg"></pre>
          <div class="cta" style="margin-top:0"><button class="btn s" type="button" id="cp">${e(t('copy'))}</button><a class="btn p" id="go" href="#form">${TG_ICON}${e(t('openTg'))}</a></div>
          <p class="small" id="hint" style="margin:10px 0 0"></p></div>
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
    for (const k of ['nm', 'ct', 'vs', 'dt', 'cm', 'sv']) if (kept[k] != null && $(k)) $(k).value = kept[k];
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
        $('vs').value.trim() ? t('visa') + ': ' + $('vs').value.trim() : '',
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

  // Analytics: fill ga4_id / yandex_metrika_id in the admin panel, nothing loads until then
  function analytics(site) {
    const ga = String(site.ga4_id || '').trim(), ym = String(site.yandex_metrika_id || '').replace(/\D/g, '');
    if (/^G-[A-Z0-9]+$/.test(ga)) {
      const sc = document.createElement('script'); sc.async = true; sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga; document.head.append(sc);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments) }; gtag('js', new Date()); gtag('config', ga);
    }
    if (ym) {
      window.ym = window.ym || function () { (ym.a = ym.a || []).push(arguments) }; window.ym.l = 1 * new Date();
      const sc = document.createElement('script'); sc.async = true; sc.src = 'https://mc.yandex.ru/metrika/tag.js'; document.head.append(sc);
      window.ym(Number(ym), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
    }
  }

  const get = p => fetch(p, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(p); return r.json() });
  Promise.all([get('data/site.json'), get('data/services.json')])
    .then(([a, b]) => { SITE = a; SERV = b; render(); analytics(a.ru || {}) })
    .catch(() => { const l = $('load'); if (l) l.textContent = T[lang].fail });
}
