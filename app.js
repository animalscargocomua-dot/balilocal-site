{
  // UI labels that are not content (content lives in data/*.json, edited in /admin)
  const T = {
    ru: { prices: 'Цены', how: 'Как проходит день', faq: 'Вопросы', book: 'Написать нам', services: 'Услуги',
      write: 'Написать в Telegram', seePrices: 'Смотреть цены', claim: 'Занять место', choose: 'Выбрать',
      pricesTitle: 'Сколько стоит', included: 'В цену уже входят госпошлина, медосмотр, психотест и наше сопровождение в полиции. Больше ничего доплачивать не нужно. Для сравнения: в агентствах на Бали те же права обычно стоят от 1,8 до 2,6 млн рупий.', howSub: 'Обычно всё укладывается в одно утро. Вот как оно проходит.', formTitle: 'Напишите нам', formSubHome: 'Выберите, что нужно, и мессенджер. Сообщение уже будет набрано, останется нажать «Отправить».', formSub: 'Выберите права и мессенджер. Сообщение уже будет набрано, останется нажать «Отправить». Дальше всё расскажем в переписке и подберём день.', visa: 'Ваша виза', docs: 'Что понадобится', who: 'Кому подойдёт',
      faqTitle: 'Что обычно спрашивают', from: 'от', more: 'Подробнее', save: 'Экономия',
      name: 'Имя', contact: 'Telegram или WhatsApp', service: 'Услуга', option: 'Какие права нужны', date: 'Желаемая дата',
      comment: 'Комментарий', send: 'Отправить заявку', copy: 'Скопировать', copied: 'Скопировано',
      openTg: 'Открыть Telegram', needName: 'Укажите имя и контакт.',
      sendTg: 'Скопируйте текст и отправьте нам в Telegram, ответим в течение 15 минут.',
      noTg: 'Скопируйте текст. Контакт для отправки скоро появится на сайте.',
      copyFail: 'Выделите текст и скопируйте вручную.', loading: 'Загрузка…', fail: 'Не удалось загрузить данные. Обновите страницу.',
      allServices: 'Все услуги', soon: 'Скоро', askSoon: 'спросить в чате', whichSvc: 'Что вас интересует', ourServices: 'Наши услуги', best: 'выгоднее' },
    en: { prices: 'Prices', how: 'How the day goes', faq: 'FAQ', book: 'Contact', services: 'Services',
      write: 'Message on Telegram', seePrices: 'See prices', claim: 'Claim a spot', choose: 'Choose',
      pricesTitle: 'What it costs', included: 'The price already includes the government fee, medical check, psych test and our escort at the police office. Nothing else to pay. For comparison, agencies in Bali usually charge IDR 1.8–2.6 million for the same licence.', howSub: 'It usually fits into one morning. Here is how it goes.', formTitle: 'Message us', formSubHome: 'Pick what you need and a messenger. The message is pre-typed, just hit Send.', formSub: "Pick your licence and messenger. The message is pre-typed, just hit Send. We'll take it from there and find you a day.", visa: 'Your visa', docs: 'What we need from you', who: "Who it's for",
      faqTitle: 'What people usually ask', from: 'from', more: 'Details', save: 'Save',
      name: 'Name', contact: 'Telegram or WhatsApp', service: 'Service', option: 'Which licence', date: 'Preferred date',
      comment: 'Comment', send: 'Send request', copy: 'Copy', copied: 'Copied',
      openTg: 'Open Telegram', needName: 'Please add your name and contact.',
      sendTg: 'Copy the text and send it to us on Telegram, we reply within 15 minutes.',
      noTg: 'Copy the text. Our contact will appear here soon.',
      copyFail: 'Select the text and copy it manually.', loading: 'Loading…', fail: "Couldn't load data. Please refresh.",
      allServices: 'All services', soon: 'Coming soon', askSoon: 'ask in chat', whichSvc: 'What do you need', ourServices: 'Our services', best: 'best value' }
  };

  const ICONS = {
    scooter: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="16" cy="46" r="9" fill="#1b1b1b"/><circle cx="50" cy="46" r="9" fill="#1b1b1b"/><path d="M14 42c3-12 12-18 26-18h6l8 18H42c-2-6-6-9-12-9H24c-6 0-9 4-10 9z" fill="#ff5a4e"/><path d="M46 24l-6-14h6" stroke="#0b6b70" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    car: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 40l6-14c1-3 4-5 7-5h22c3 0 6 2 7 5l6 14v8H8z" fill="#0b6b70"/><path d="M18 28l3-6h22l3 6z" fill="#9ed8dc"/><circle cx="19" cy="48" r="6" fill="#1b1b1b"/><circle cx="45" cy="48" r="6" fill="#1b1b1b"/></svg>',
    document: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 6h24l10 10v42H16z" fill="#fff4d6" stroke="#0b6b70" stroke-width="3"/><path d="M22 26h20M22 34h20M22 42h12" stroke="#0b6b70" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="48" r="8" fill="#ff5a4e"/></svg>',
    passport: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="6" width="36" height="52" rx="5" fill="#0b6b70"/><circle cx="32" cy="28" r="9" fill="none" stroke="#ffc53d" stroke-width="3"/><path d="M22 46h20" stroke="#ffc53d" stroke-width="3" stroke-linecap="round"/></svg>',
    medical: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l22 8v16c0 14-9 24-22 28C19 54 10 44 10 30V14z" fill="#c8102e"/><path d="M28 20h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff"/></svg>',
    home: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 30L32 10l24 20v26H8z" fill="#ffc53d"/><path d="M4 32L32 8l28 24" stroke="#ff5a4e" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="18" fill="#0b6b70"/></svg>'
  };

  const $ = i => document.getElementById(i);
  const root = document.documentElement;
  const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => Number(n || 0).toLocaleString(root.dataset.lang === 'en' ? 'en-US' : 'ru-RU').replace(/\u00a0/g, ' ');
  const tgName = v => String(v || '').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '');

  let SITE = null, SERV = null;
  const BASE = document.body.dataset.base || '';
  const PAGE_SVC = document.body.dataset.service || '';
  const rel = u => /^(https?:|\/|#|\?)/.test(u) ? u : BASE + u;
  // Each language has its own URL (/ and /en/); the page says which one it is.
  const FIXED = document.body.dataset.lang || '';
  let lang = FIXED || 'ru';
  if (!FIXED) try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ru' } catch (x) {}
  const HOME = () => lang === 'en' ? rel('en/') : (BASE || './');
  const PAGE = p => rel((lang === 'en' ? 'en/' : '') + p);

  const pick = (data) => data?.[lang] || data?.ru || {};
  const t = k => T[lang][k];

  const TG_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.2-8.3c.4-.4-.1-.6-.6-.2L6.1 13.4 1.2 11.9c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.7z"/></svg>';
  const WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  const yearsWord = n => lang === 'en' ? (n + ' years') : (n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'год' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'года' : 'лет'));
  const cardHTML = $('visual').innerHTML;
  const guidesRU = document.querySelector('#guides .guides').innerHTML;
  const guidesEN = '<a class="svc" href="'+BASE+'guides/bali-driving-licence-tourist.html"><h3>Bali driving licence on a tourist visa</h3><span class="note">Yes, you can. Here is how</span></a><a class="svc" href="'+BASE+'guides/indonesian-licence-asean.html"><h3>Where the Indonesian licence is valid</h3><span class="note">Thailand, Vietnam and 7 more countries</span></a>';

  function render() {
    root.lang = lang; root.dataset.lang = lang;
    $('l-ru').setAttribute('aria-pressed', lang === 'ru');
    $('l-en').setAttribute('aria-pressed', lang === 'en');
    const site = pick(SITE);
    const list = (pick(SERV).services || []).filter(s => s.active !== false);
    const id = PAGE_SVC || new URLSearchParams(location.search).get('s');
    const svc = list.find(s => s.id === id && !s.soon) || null;
    const tg = tgName(site.telegram);
    const tgUrl = tg ? 'https://t.me/' + tg : '';
    const wa = String(site.whatsapp || '').replace(/\D/g, '');

    $('logo').innerHTML = e(site.brand || 'BaliLocal').replace(/^(Bali)(.+)$/, '$1<b>$2</b>'); $('logo').href = HOME();
    $('f1').textContent = '© ' + (site.brand || 'BaliLocal');
    $('f2').textContent = site.footer || '';
    $('navtg').href = tgUrl || '#form';
    $('gh').textContent = lang === 'ru' ? 'Полезно знать' : 'Good to know';
    document.querySelector('#guides .guides').innerHTML = lang === 'ru' ? guidesRU : guidesEN;
    const guidesHref = rel(lang === 'ru' ? 'guides/' : 'guides/index-en.html');
    const navItems = svc
      ? [[HOME(), t('allServices')], ['#price', t('prices')], ['#how', t('how')], ['#faq', t('faq')], ['#form', t('book')]]
      : [['#services', t('services')], [guidesHref, lang === 'ru' ? 'Статьи' : 'Guides'], ['#form', t('book')]];
    $('links').innerHTML = navItems.map(([h, l]) => `<a href="${h}">${e(l)}</a>`).join('');
    LINKS.tg = tgUrl; LINKS.wa = wa;
    $('cta').innerHTML = !svc
      ? `<a class="btn p" href="${e(PAGE('prava/'))}">${e(lang === 'ru' ? 'Оформить права' : 'Get a licence')}</a><a class="btn wa" id="cwa" href="${e(waLink(null) || '#form')}">${WA_ICON}WhatsApp</a>`
      : `<a class="btn p" id="ctg" href="${e(tgLink(null) || '#form')}">${TG_ICON}Telegram</a><a class="btn wa" id="cwa" href="${e(waLink(null) || '#form')}">${WA_ICON}WhatsApp</a>`;
    $('fab').href = tgLink(null) || '#form'; $('fabwa').href = waLink(null) || '#form';

    const img = (svc && svc.image) || site.hero_image;
    if (img && /^(https:\/\/|\/|assets\/)/.test(img)) { $('visual').innerHTML = ''; const im = new Image(); im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; im.src = rel(img); im.alt = svc?.title || site.brand || ''; $('visual').append(im) }
    else if (!svc) $('visual').innerHTML = tilesHTML(pick(SERV).services || []);
    else if (!$('visual').querySelector('.lic')) $('visual').innerHTML = cardHTML;

    const years = Number(site.years) || 0;
    const facts = [];
    if (years) facts.push((lang === 'ru' ? 'Работаем ' : 'In business for ') + yearsWord(years));
    if (svc) {
      document.title = (svc.tagline || svc.title || '') + ' — ' + (site.brand || 'BaliLocal');
      const min = Math.min(...(svc.plans || []).map(p => p.price).filter(Boolean));
      if (isFinite(min)) facts.push(t('from') + ' ' + money(min) + ' IDR');
      facts.push(lang === 'ru' ? 'Права на 5 лет' : 'Valid for 5 years');
      facts.push(lang === 'ru' ? 'Оплата после получения' : 'Pay after you get it');
      $('h1').textContent = svc.tagline || svc.title || '';
      $('lead').textContent = svc.summary || '';
      $('rest').innerHTML = serviceHTML(svc) + contactHTML(list, svc, site);
    } else {
      document.title = (site.brand || 'BaliLocal') + ' — ' + (lang === 'ru' ? 'права, байк и жильё на Бали' : 'licence, bike and housing in Bali');
      $('h1').textContent = site.hero_title || '';
      $('lead').textContent = site.hero_text || '';
      facts.push(lang === 'ru' ? 'Права от 1 500 000 IDR' : 'Licence from IDR 1,500,000');
      facts.push(lang === 'ru' ? 'Оплата после получения' : 'Pay after you get it');
      $('rest').innerHTML = homeHTML(list) + contactHTML(list, null, site);
    }
    facts.push(lang === 'ru' ? 'Говорим по-русски и по-английски' : 'We speak Russian and English');
    $('facts').innerHTML = facts.map(f => `<li>${e(f)}</li>`).join('');
    bindContact(list, svc);
  }

  function tilesHTML(all) {
    return `<ul class="tiles">` + all.filter(s => s.active !== false).map((s, i) => {
      const href = s.soon ? '#form' : (s.page ? PAGE(s.page) : '?s=' + encodeURIComponent(s.id));
      return `<li${s.soon ? ' class="soon"' : ''}><a href="${e(href)}"${s.soon ? ` data-plan="${i}"` : ''}>${ICONS[s.icon] || ICONS.document}<span><b>${e(s.title)}</b><small>${e(s.soon ? t('soon') + ' · ' + t('askSoon') : (s.price_from ? t('from') + ' ' + money(s.price_from) + ' IDR' : ''))}</small></span><i aria-hidden="true">→</i></a></li>`;
    }).join('') + `</ul>`;
  }

  function homeHTML(list) {
    return `<section class="band" id="services" style="padding-top:0"><div class="in"><h2>${e(t('ourServices'))}</h2><div class="svcs">` +
      list.map((s, i) => {
        const inner = `${ICONS[s.icon] || ICONS.document}<h3>${e(s.title)}</h3><span class="note">${e(s.tagline)}</span>` +
          (s.soon ? `<span class="from soonb">${e(t('soon'))}</span>` : (s.price_from ? `<span class="from">${e(t('from'))} ${money(s.price_from)} IDR</span>` : ''));
        return s.soon ? `<a class="svc soon" href="#form" data-plan="${i}">${inner}</a>` : `<a class="svc" href="${e(s.page ? PAGE(s.page) : '?s=' + encodeURIComponent(s.id))}">${inner}</a>`;
      }).join('') + `</div></div></section>`;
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

  const LINKS = { tg: '', wa: '' };
  const PLAN_CODE = n => String(n || '').toLowerCase().replace(/sim/g, '').replace(/[^a-z]/g, '') || 'x';
  const msgText = (svc, p) => {
    if (!PAGE_SVC && !CUR.page) {
      const s = p || svc;
      return lang === 'ru' ? `Здравствуйте! Хочу узнать про «${s ? s.title : ''}». Нашёл вас на сайте.` : `Hi! I'd like to ask about "${s ? s.title : ''}". Found you on your website.`;
    }
    const what = p ? p.name : '';
    return lang === 'ru'
      ? `Здравствуйте! Хочу оформить права${what ? ' ' + what : ''}. Нашёл вас на сайте.`
      : `Hi! I'd like to get a${what ? ' ' + what : ''} driving licence. Found you on your website.`;
  };
  const CUR = { svc: null, p: null, page: false };
  const tgLink = p => LINKS.tg ? LINKS.tg + '?start=' + encodeURIComponent(CUR.page ? (((CUR.svc && CUR.svc.id) || 'site') + '_' + (p ? PLAN_CODE(p.name) : 'x') + '_' + lang) : ((p && p.id) || 'site') + '_x_' + lang) : '';
  const waLink = p => LINKS.wa ? 'https://wa.me/' + LINKS.wa + '?text=' + encodeURIComponent(msgText(CUR.svc, p)) : '';

  function contactHTML(list, svc, site) {
    const plans = svc ? (svc.plans || []) : list.map(s => ({ name: s.title, price: s.soon ? 0 : s.price_from, soon: s.soon }));
    return `<section class="band soft" id="form"><div class="in split"><div><h2>${e(t('formTitle'))}</h2><p>${e(svc ? t('formSub') : t('formSubHome'))}</p></div><div>` +
      (plans.length ? `<p class="small" style="margin:0 0 10px">${e(svc ? t('option') : t('whichSvc'))}</p><div class="pills" role="radiogroup" aria-label="${e(t('option'))}">` +
        plans.map((p, i) => `<button type="button" role="radio" class="pill" data-i="${i}" aria-checked="${i === 0}">${e(p.name)}<small>${p.soon ? e(t('soon')) : (svc ? '' : e(t('from')) + ' ') + money(p.price) + ' IDR'}</small></button>`).join('') + `</div>` : '') +
      `<div class="go"><a class="btn big tgb" id="gotg" href="#form">${TG_ICON}<span>${e(lang === 'ru' ? 'Написать в Telegram' : 'Message on Telegram')}</span></a>` +
      `<a class="btn big wa" id="gowa" href="#form">${WA_ICON}<span>${e(lang === 'ru' ? 'Написать в WhatsApp' : 'Message on WhatsApp')}</span></a></div>` +
      `<p class="small" id="preview" style="margin-top:14px"></p></div></div></section>`;
  }

  function bindContact(list, svc) {
    CUR.page = !!svc; CUR.svc = svc || null;
    const plans = svc ? (svc.plans || []) : list;
    const set = i => {
      CUR.p = plans[i] || null;
      document.querySelectorAll('.pill').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.i === i)));
      $('gotg').href = tgLink(CUR.p) || '#form';
      $('gowa').href = waLink(CUR.p) || '#form';
      $('preview').textContent = (LINKS.tg || LINKS.wa)
        ? (lang === 'ru' ? 'Сообщение будет готово: «' : 'Your message will be ready: "') + msgText(CUR.svc, CUR.p) + (lang === 'ru' ? '»' : '"')
        : '';
    };
    document.querySelectorAll('.pill').forEach(b => b.addEventListener('click', () => set(+b.dataset.i)));
    document.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => set(+b.dataset.plan)));
    set(0);
  }

  const setLang = l => {
    try { localStorage.setItem('lang', l) } catch (x) {}
    const alt = document.querySelector(`link[rel="alternate"][hreflang="${l}"]`);
    if (FIXED && l !== FIXED && alt) { location.href = alt.href + location.hash; return }
    lang = l; if (SITE) render();
  };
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
  Promise.all([get(BASE + 'data/site.json'), get(BASE + 'data/services.json')])
    .then(([a, b]) => { SITE = a; SERV = b; render(); analytics(a.ru || {}) })
    .catch(() => { const l = $('load'); if (l) l.textContent = T[lang].fail });
}
