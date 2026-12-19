'use strict';
const asset = require('../lib/assets');
const { esc, formatPrice, formatDate } = require('../lib/util');
const { T, AMENITIES, TYPES, CURRENCIES } = require('../lib/i18n');
const img = require('../lib/images');

const tRu = T.ru;
const STATUS = {
  draft: 'Черновик', published: 'Опубликован', reserved: 'Забронирован', closed: 'Продан / сдан', unpublished: 'Снят с публикации', archived: 'В архиве',
};
const statusText = (v) => (v.status === 'closed' ? (v.deal_type === 'sale' ? 'Продан' : 'Сдан') : STATUS[v.status]);

function layout({ title, csrf, active = '', body, flash = '' }) {
  const link = (href, key, label, icon) => `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${icon}<span>${label}</span></a>`;
  return `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(title)} · BaliLocal Admin</title>
<link rel="icon" href="/static/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${asset.v('admin.css')}"></head>
<body>
<div class="shell">
  <aside class="side">
    <a class="brand" href="/admin/villas">Bali<b>Local</b><small>админка</small></a>
    <nav>
      ${link('/admin/villas', 'villas', 'Объявления', '<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9H4z"/></svg>')}
      ${link('/admin/villas/new', 'new', 'Новая вилла', '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>')}
      ${link('/admin/articles', 'articles', 'Статьи', '<svg viewBox="0 0 24 24"><path d="M6 4h9l3 3v13H6zM9 10h6M9 14h6"/></svg>')}
      ${link('/admin/faq', 'faq', 'Вопросы', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M10 9.5a2 2 0 1 1 3 1.7c-.7.4-1 .9-1 1.8M12 16v.01"/></svg>')}
      ${link('/admin/trash', 'trash', 'Корзина', '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg>')}
      ${link('/admin/password', 'password', 'Пароль', '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>')}
      ${link('/admin/settings', 'settings', 'Настройки', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/></svg>')}
    </nav>
    <div class="side-foot">
      <a href="/ru/" target="_blank" rel="noopener">Открыть сайт ↗</a>
      <form method="post" action="/admin/logout"><input type="hidden" name="_csrf" value="${esc(csrf)}"><button type="submit">Выйти</button></form>
    </div>
  </aside>
  <main class="content" id="main">
    ${flash}
    ${body}
  </main>
</div>
<script src="${asset.v('admin.js')}" defer></script>
</body></html>`;
}

function flashBox(msg, kind = 'ok', extra = '') {
  if (!msg) return '';
  return `<div class="flash flash-${kind}" role="status">${esc(msg)}${extra}</div>`;
}

function login({ error, next, configured }) {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Вход · BaliLocal</title><link rel="stylesheet" href="${asset.v('admin.css')}"></head>
<body class="login-body"><main class="login">
  <p class="brand">Bali<b>Local</b><small>админка</small></p>
  <h1>Вход</h1>
  ${!configured ? '<p class="flash flash-err">Вход не настроен: задайте ADMIN_USER и ADMIN_PASSWORD_HASH в файле .env (см. README).</p>' : ''}
  ${error ? `<p class="flash flash-err" role="alert">${esc(error)}</p>` : ''}
  <form method="post" action="/admin/login">
    <input type="hidden" name="next" value="${esc(next || '')}">
    <label class="fld"><span>Логин</span><input name="user" autocomplete="username" required autofocus></label>
    <label class="fld"><span>Пароль</span><input name="password" type="password" autocomplete="current-password" required></label>
    <button class="btn btn-primary btn-block" type="submit">Войти</button>
  </form>
</main></body></html>`;
}

// ---------- Список объявлений ----------
function villasList({ rows, q, counts, csrf, flash }) {
  const sel = (k, v) => (q[k] === v ? ' selected' : '');
  const tab = (deal, label) => `<a class="tab" href="?${new URLSearchParams({ ...q, deal }).toString()}"${(q.deal || '') === deal ? ' aria-current="page"' : ''}>${label} <span>${counts[deal || 'all']}</span></a>`;
  const body = `
  <header class="page-top"><div><h1>Объявления</h1><p class="muted">Продажа и аренда вилл. Черновики видите только вы.</p></div>
    <a class="btn btn-primary" href="/admin/villas/new">+ Новая вилла</a></header>
  <div class="tabs">${tab('', 'Все')}${tab('sale', 'Продажа')}${tab('rent', 'Аренда')}</div>
  <form class="toolbar" method="get">
    <input type="hidden" name="deal" value="${esc(q.deal || '')}">
    <label class="search"><span class="sr">Поиск</span><input type="search" name="q" value="${esc(q.q || '')}" placeholder="Поиск по названию, району, URL"></label>
    <select name="status" data-autosubmit aria-label="Статус"><option value="">Все статусы</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${sel('status', k)}>${v}</option>`).join('')}</select>
    <button class="btn" type="submit">Найти</button>
  </form>
  ${rows.length ? `<div class="vlist">${rows.map((v) => `
    <article class="vrow">
      <a class="vthumb" href="/admin/villas/${v.id}">${v.cover ? `<img src="${img.src(v.cover.file, 480)}" alt="">` : '<span>нет фото</span>'}</a>
      <div class="vinfo">
        <a class="vtitle" href="/admin/villas/${v.id}">${esc(v.title_ru || 'Без названия')}</a>
        <p class="muted small">${v.deal_type === 'sale' ? 'Продажа' : 'Аренда'} · ${esc(v.area || 'район не указан')} · ${v.price_on_request ? 'цена по запросу' : esc(formatPrice(v.price, v.currency, 'ru'))}${v.deal_type === 'rent' && v.rent_period ? ' ' + tRu['per_' + v.rent_period] : ''}</p>
        <p class="muted small">Создано ${formatDate(v.created_at, 'ru')} · обновлено ${formatDate(v.updated_at, 'ru', true)} · фото: ${v.photo_count}</p>
      </div>
      <span class="vpills">${v.is_example ? '<span class="pill pill-example">Пример</span>' : ''}${v.photo_count ? '' : '<span class="pill pill-warn" title="На сайте показывается заглушка вместо фото">Нужны фото</span>'}<span class="pill pill-${v.status}">${statusText(v)}</span></span>
      <div class="vact">
        <a class="btn btn-sm" href="/admin/villas/${v.id}">Изменить</a>
        <a class="btn btn-sm btn-ghost" href="/admin/villas/${v.id}/preview" target="_blank" rel="noopener">Просмотр</a>
      </div>
    </article>`).join('')}</div>`
    : `<div class="empty-box"><h2>${q.q || q.status || q.deal ? 'Ничего не найдено' : 'Пока нет ни одной виллы'}</h2><p class="muted">${q.q || q.status || q.deal ? 'Измените поиск или фильтры.' : 'Создайте первое объявление - сначала оно сохранится как черновик.'}</p><a class="btn btn-primary" href="/admin/villas/new">+ Новая вилла</a></div>`}`;
  return layout({ title: 'Объявления', csrf, active: 'villas', body, flash });
}

// ---------- Форма виллы ----------
function field(name, label, v, errors, { type = 'text', hint = '', req = false, max = 0, attrs = '', ph = '' } = {}) {
  const val = v[name] ?? '';
  const err = errors[name];
  const id = 'f_' + name;
  const control = type === 'textarea'
    ? `<textarea id="${id}" name="${name}" ${attrs.includes('rows') ? '' : 'rows="4"'} ${max ? `maxlength="${max}" data-count` : ''} ${attrs} ${err ? 'aria-invalid="true"' : ''} aria-describedby="${id}_h" placeholder="${esc(ph)}">${esc(val)}</textarea>`
    : `<input id="${id}" name="${name}" type="${type}" value="${esc(val)}" ${req ? 'required' : ''} ${max ? `maxlength="${max}" data-count` : ''} ${attrs} ${err ? 'aria-invalid="true"' : ''} aria-describedby="${id}_h" placeholder="${esc(ph)}">`;
  return `<div class="fld${err ? ' has-err' : ''}"><label for="${id}">${label}${req ? ' <i class="req" title="обязательно">*</i>' : ''}</label>${control}
    <p class="hint" id="${id}_h">${err ? `<span class="err">${esc(err)}</span>` : esc(hint)}${max ? ` <span class="counter" data-for="${id}"></span>` : ''}</p></div>`;
}
function selectField(name, label, v, errors, options, { req = false, hint = '', empty = '' } = {}) {
  const err = errors[name];
  return `<div class="fld${err ? ' has-err' : ''}"><label for="f_${name}">${label}${req ? ' <i class="req">*</i>' : ''}</label>
    <select id="f_${name}" name="${name}" ${err ? 'aria-invalid="true"' : ''}>${empty ? `<option value="">${empty}</option>` : ''}${options.map(([k, l]) => `<option value="${k}"${String(v[name] ?? '') === String(k) ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <p class="hint">${err ? `<span class="err">${esc(err)}</span>` : esc(hint)}</p></div>`;
}

function villaForm({ v, photos = [], errors = {}, csrf, flash, isNew, siteUrl, problems = [] }) {
  const am = new Set(JSON.parse(v.amenities || '[]'));
  const deal = v.deal_type || '';
  const errCount = Object.keys(errors).length;
  const urlBase = deal === 'rent' ? '/ru/arenda-vill/' : '/ru/prodazha-vill/';
  const body = `
  <form class="vform" method="post" action="${isNew ? '/admin/villas' : `/admin/villas/${v.id}`}" novalidate data-deal="${esc(deal)}">
    <input type="hidden" name="_csrf" value="${esc(csrf)}">
    <header class="page-top">
      <div>
        <p class="muted small"><a href="/admin/villas">← Все объявления</a></p>
        <h1>${isNew ? 'Новая вилла' : esc(v.title_ru || 'Без названия')}</h1>
        ${!isNew ? `<p class="muted small">Создано ${formatDate(v.created_at, 'ru', true)} · обновлено ${formatDate(v.updated_at, 'ru', true)}${v.published_at ? ` · впервые опубликовано ${formatDate(v.published_at, 'ru')}` : ''}</p>` : ''}
      </div>
    </header>
    ${errCount ? `<div class="flash flash-err" role="alert">Не сохранено: проверьте ${errCount} ${errCount === 1 ? 'поле' : 'поля'}, отмеченные красным.</div>` : ''}
    ${problems.length ? `<div class="flash flash-warn" role="alert">Чтобы опубликовать: ${problems.map(esc).join('; ')}. Объявление сохранено как черновик.</div>` : ''}

    <div class="form-grid">
      <div class="form-main">
        <section class="panel">
          <h2>Тип сделки</h2>
          <div class="deal-pick${errors.deal_type ? ' has-err' : ''}" role="radiogroup" aria-label="Тип сделки">
            <label><input type="radio" name="deal_type" value="sale"${deal === 'sale' ? ' checked' : ''}><span><b>Продажа</b><small>Цена за объект, форма владения</small></span></label>
            <label><input type="radio" name="deal_type" value="rent"${deal === 'rent' ? ' checked' : ''}><span><b>Аренда</b><small>Цена за период, минимальный срок</small></span></label>
          </div>
          ${errors.deal_type ? `<p class="hint"><span class="err">${errors.deal_type}</span></p>` : ''}
          <div class="row2">
            ${selectField('property_type', 'Тип объекта', v, errors, TYPES.map((k) => [k, tRu.types[k]]))}
          </div>
        </section>

        <section class="panel">
          <h2>Название и описание</h2>
          <div class="lang-tabs" role="tablist">${['ru', 'en', 'uk', 'id'].map((l, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-lang="${l}">${l.toUpperCase()}${l !== 'ru' && v['title_' + l] ? ' ✓' : ''}</button>`).join('')}</div>
          <div class="lang-pane" data-pane="ru">
            ${field('title_ru', 'Название', v, errors, { req: true, max: 120, hint: 'Например: «Вилла с тремя спальнями у рисовых полей»' })}
            ${field('summary_ru', 'Краткое описание', v, errors, { type: 'textarea', max: 300, attrs: 'rows="2"', hint: 'Одно-два предложения для карточки и начала страницы' })}
            ${field('description_ru', 'Полное описание', v, errors, { type: 'textarea', attrs: 'rows="10"', hint: 'Пустая строка - новый абзац. «## » в начале строки - подзаголовок, «- » - пункт списка' })}
          </div>
          <div class="lang-pane" data-pane="en" hidden>
            <p class="muted small">Английская версия страницы появится на сайте, только если заполнено название на английском.</p>
            ${field('title_en', 'Title', v, errors, { max: 120 })}
            ${field('summary_en', 'Short description', v, errors, { type: 'textarea', max: 300, attrs: 'rows="2"' })}
            ${field('description_en', 'Full description', v, errors, { type: 'textarea', attrs: 'rows="10"' })}
          </div>
          ${[['uk', 'Українська', 'Назва', 'Короткий опис', 'Повний опис', 'Уточнення локації', 'Умови продажу', 'Умови оренди'], ['id', 'Bahasa Indonesia', 'Judul', 'Deskripsi singkat', 'Deskripsi lengkap', 'Keterangan lokasi', 'Ketentuan penjualan', 'Ketentuan sewa']].map(([l, name, t1, t2, t3, t4, t5, t6]) => `
          <div class="lang-pane" data-pane="${l}" hidden>
            <p class="muted small">Версия «${name}» появится на сайте, только если заполнено название на этом языке. Пустые поля возьмутся из английской версии.</p>
            ${field('title_' + l, t1, v, errors, { max: 120 })}
            ${field('summary_' + l, t2, v, errors, { type: 'textarea', max: 300, attrs: 'rows="2"' })}
            ${field('description_' + l, t3, v, errors, { type: 'textarea', attrs: 'rows="10"' })}
            ${field('location_public_' + l, t4, v, errors)}
            <div class="only-sale">${field('sale_terms_' + l, t5, v, errors, { type: 'textarea' })}</div>
            <div class="only-rent">${field('rent_terms_' + l, t6, v, errors, { type: 'textarea' })}</div>
            <div class="row2">${field('seo_title_' + l, 'SEO title (' + l.toUpperCase() + ')', v, errors, { max: 70 })}${field('seo_desc_' + l, 'SEO description (' + l.toUpperCase() + ')', v, errors, { type: 'textarea', max: 170, attrs: 'rows="2"' })}</div>
          </div>`).join('')}
        </section>

        <section class="panel">
          <h2>Цена и условия</h2>
          <div class="row3">
            ${field('price', 'Цена', v, errors, { type: 'text', attrs: 'inputmode="decimal"', hint: 'Только число', ph: '450000' })}
            ${selectField('currency', 'Валюта', v, errors, CURRENCIES.map((c) => [c, c]))}
            <div class="only-rent">${selectField('rent_period', 'Период оплаты', v, errors, [['night', 'за ночь'], ['month', 'в месяц'], ['year', 'в год']], { empty: '- выберите -', req: true })}</div>
          </div>
          <label class="check"><input type="checkbox" name="price_on_request" value="1"${v.price_on_request ? ' checked' : ''}><span>Цена по запросу (не показывать цену на сайте)</span></label>
          <div class="only-sale">
            <div class="row3">
              ${selectField('ownership', 'Форма владения', v, errors, [['leasehold', 'Лизхолд'], ['freehold', 'Фрихолд']], { empty: '- не указано -' })}
              ${field('lease_years', 'Срок лизхолда, лет', v, errors, { attrs: 'inputmode="numeric"' })}
            </div>
            ${field('sale_terms_ru', 'Условия продажи (RU)', v, errors, { type: 'textarea', hint: 'Порядок оплаты, что входит в цену, налоги и сборы - только подтверждённые сведения' })}
            ${field('sale_terms_en', 'Sale terms (EN)', v, errors, { type: 'textarea' })}
          </div>
          <div class="only-rent">
            <div class="row3">
              ${field('min_term', 'Минимальный срок', v, errors, { attrs: 'inputmode="numeric"' })}
              ${selectField('min_term_unit', 'Единица', v, errors, [['day', 'дней'], ['month', 'месяцев'], ['year', 'лет']])}
            </div>
            ${field('rent_terms_ru', 'Условия аренды (RU)', v, errors, { type: 'textarea', hint: 'Депозит, предоплата, что входит в стоимость (уборка, интернет, электричество)' })}
            ${field('rent_terms_en', 'Rental terms (EN)', v, errors, { type: 'textarea' })}
          </div>
        </section>

        <section class="panel">
          <h2>Характеристики</h2>
          <div class="row4">
            ${field('bedrooms', 'Спальни', v, errors, { attrs: 'inputmode="numeric"' })}
            ${field('bathrooms', 'Ванные', v, errors, { attrs: 'inputmode="numeric"' })}
            ${field('building_area', 'Дом, м²', v, errors, { attrs: 'inputmode="decimal"' })}
            ${field('land_area', 'Земля, м²', v, errors, { attrs: 'inputmode="decimal"', hint: '1 сотка (are) = 100 м²' })}
          </div>
          <fieldset class="amen-pick"><legend>Удобства</legend>
            ${AMENITIES.map((a) => `<label class="chip"><input type="checkbox" name="amenities" value="${a}"${am.has(a) ? ' checked' : ''}><span>${tRu.am[a]}</span></label>`).join('')}
          </fieldset>
        </section>

        <section class="panel">
          <h2>Локация</h2>
          <div class="row3">
            ${field('country', 'Страна', v, errors)}
            ${field('island', 'Остров', v, errors)}
            ${field('area', 'Район', v, errors, { req: true, hint: 'Например: Чангу, Убуд, Улувату. Используется в фильтрах', attrs: 'list="areas"' })}
          </div>
          <div class="row2">
            ${field('location_public', 'Уточнение для сайта (RU)', v, errors, { hint: 'Например: «5 минут до пляжа». Без точного адреса' })}
            ${field('location_public_en', 'Location note (EN)', v, errors)}
          </div>
          <label class="check"><input type="checkbox" name="show_area" value="0"${v.show_area === 0 ? ' checked' : ''}><span>Скрыть район на сайте (показывать только «Бали»)</span></label>
          <div class="private">
            ${field('address_private', 'Точный адрес - только для админки', v, errors, { type: 'textarea', attrs: 'rows="2"', hint: 'Никогда не показывается на сайте' })}
          </div>
        </section>

        ${isNew ? `<section class="panel"><h2>Фотографии</h2><p class="muted">Сохраните черновик - после этого здесь появится загрузка фото.</p></section>` : photoPanel(v, photos, csrf)}

        <section class="panel">
          <h2>Контакт для этого объявления</h2>
          <p class="muted small">Оставьте пустым, чтобы использовать общие контакты из настроек.</p>
          <div class="row3">
            ${field('contact_whatsapp', 'WhatsApp', v, errors, { ph: '+62...' })}
            ${field('contact_telegram', 'Telegram', v, errors, { ph: '@username' })}
            ${field('contact_email', 'Email', v, errors, { type: 'email' })}
          </div>
        </section>

        <section class="panel">
          <h2>SEO</h2>
          <div class="fld${errors.slug ? ' has-err' : ''}"><label for="f_slug">URL объекта</label>
            <div class="slug"><span>${esc(siteUrl.replace(/\/$/, ''))}<span class="slug-base">${urlBase}</span></span><input id="f_slug" name="slug" value="${esc(v.slug || '')}" pattern="[a-z0-9-]*" placeholder="создастся из названия"></div>
            <p class="hint">Латиница, цифры и дефисы. Общий для RU и EN.</p></div>
          <div class="row2">
            <div>${field('seo_title_ru', 'SEO-заголовок (RU)', v, errors, { max: 70, hint: 'Если пусто - берётся название' })}
            ${field('seo_desc_ru', 'SEO-описание (RU)', v, errors, { type: 'textarea', max: 170, attrs: 'rows="3"', hint: 'Если пусто - берётся краткое описание' })}</div>
            <div>${field('seo_title_en', 'SEO title (EN)', v, errors, { max: 70 })}
            ${field('seo_desc_en', 'SEO description (EN)', v, errors, { type: 'textarea', max: 170, attrs: 'rows="3"' })}</div>
          </div>
          <div class="serp" aria-label="Как может выглядеть в поиске"><span class="serp-url"></span><span class="serp-title"></span><span class="serp-desc"></span></div>
        </section>

        <section class="panel">
          <h2>Заметки</h2>
          ${field('admin_notes', 'Внутренние заметки', v, errors, { type: 'textarea', attrs: 'rows="3"', hint: 'Видны только в админке: владелец, комиссия, ключи и т. п.' })}
        </section>
      </div>

      <aside class="form-side">
        <div class="panel sticky">
          <h2>Публикация</h2>
          ${selectField('status', 'Статус', v, errors, [
            ['draft', 'Черновик - не виден на сайте'], ['published', 'Опубликован - доступен'], ['reserved', 'Забронирован - виден с меткой'],
            ['closed', 'Продан / сдан - виден с меткой'], ['unpublished', 'Снят с публикации'], ['archived', 'В архиве'],
          ], { hint: 'Для публикации нужны описание и хотя бы одно фото' })}
          <label class="check"><input type="checkbox" name="is_example" value="1"${v.is_example ? ' checked' : ''}><span>Пример объявления (не реальный объект) - на сайте будет метка «Пример»</span></label>
          <button class="btn btn-primary btn-block" type="submit" name="_action" value="save">Сохранить</button>
          ${!isNew ? `<a class="btn btn-block" href="/admin/villas/${v.id}/preview" target="_blank" rel="noopener">Предпросмотр RU ↗</a>
          ${['en', 'uk', 'id'].filter((l) => v['title_' + l]).map((l) => `<a class="btn btn-block btn-ghost" href="/admin/villas/${v.id}/preview?lang=${l}" target="_blank" rel="noopener">Предпросмотр ${l.toUpperCase()} ↗</a>`).join('')}
          ${['published', 'reserved', 'closed'].includes(v.status) ? `<a class="btn btn-block btn-ghost" href="${v.deal_type === 'rent' ? '/ru/arenda-vill/' : '/ru/prodazha-vill/'}${esc(v.slug)}/" target="_blank" rel="noopener">Страница на сайте ↗</a>` : ''}` : ''}
          ${!isNew ? `<hr><button class="btn btn-block btn-danger" type="submit" form="del-form">Удалить в корзину</button><p class="hint">Можно восстановить из корзины.</p>` : ''}
        </div>
      </aside>
    </div>
  </form>
  ${!isNew ? `<form id="del-form" method="post" action="/admin/villas/${v.id}/delete" data-confirm="Переместить «${esc(v.title_ru)}» в корзину? Объявление исчезнет с сайта, но его можно будет восстановить."><input type="hidden" name="_csrf" value="${esc(csrf)}"></form>` : ''}
  <datalist id="areas"></datalist>`;
  return layout({ title: isNew ? 'Новая вилла' : v.title_ru, csrf, active: isNew ? 'new' : 'villas', body, flash });
}

function photoPanel(v, photos, csrf) {
  return `<section class="panel" id="photos" data-villa="${v.id}" data-csrf="${esc(csrf)}">
    <h2>Фотографии <span class="muted small">(${photos.length})</span></h2>
    <p class="muted small">JPG, PNG, WebP, AVIF или HEIC до 15 МБ, минимум 600×400. Перетаскивайте фото, чтобы менять порядок. Метаданные и геолокация из фото удаляются.</p>
    <label class="drop" tabindex="0">
      <input type="file" name="photos" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" multiple>
      <span><b>Выберите фото</b> или перетащите сюда</span>
    </label>
    <div class="upload-status" aria-live="polite"></div>
    <ul class="photos">${photos.map((p, i) => `
      <li class="photo${p.is_cover ? ' is-cover' : ''}" draggable="true" data-id="${p.id}">
        <img src="${img.src(p.file, 480)}" alt="">
        ${p.is_cover || (i === 0 && !photos.some((x) => x.is_cover)) ? '<span class="cover-tag">Обложка</span>' : ''}
        <div class="photo-tools">
          <button type="button" class="btn btn-xs" data-cover="${p.id}"${p.is_cover ? ' disabled' : ''}>Сделать обложкой</button>
          <button type="button" class="btn btn-xs btn-danger" data-del="${p.id}" aria-label="Удалить фото">Удалить</button>
        </div>
        <label class="alt"><span>Описание фото (alt)</span><input data-alt="ru" data-id="${p.id}" value="${esc(p.alt_ru)}" placeholder="Например: гостиная с выходом к бассейну"></label>
        <label class="alt"><span>Alt (EN)</span><input data-alt="en" data-id="${p.id}" value="${esc(p.alt_en)}"></label>
        <span class="move"><button type="button" class="btn btn-xs" data-move="-1" aria-label="Переместить левее">←</button><button type="button" class="btn btn-xs" data-move="1" aria-label="Переместить правее">→</button></span>
      </li>`).join('')}
    </ul>
    ${photos.length ? '' : '<p class="flash flash-warn no-photos">Реальных фото объекта пока нет - на сайте показывается заглушка «Фото объекта готовятся». Загрузите фото этой виллы: фотографии других объектов использовать нельзя.</p>'}
  </section>`;
}

function trash({ rows, csrf, flash }) {
  const body = `<header class="page-top"><div><h1>Корзина</h1><p class="muted">Удалённые объявления не видны на сайте. Их можно восстановить или удалить навсегда вместе с фото.</p></div></header>
  ${rows.length ? `<div class="vlist">${rows.map((v) => `<article class="vrow">
    <span class="vthumb">${v.cover ? `<img src="${img.src(v.cover.file, 480)}" alt="">` : '<span>нет фото</span>'}</span>
    <div class="vinfo"><b>${esc(v.title_ru || 'Без названия')}</b><p class="muted small">${v.deal_type === 'sale' ? 'Продажа' : 'Аренда'} · удалено ${formatDate(v.deleted_at, 'ru', true)}</p></div>
    <div class="vact">
      <form method="post" action="/admin/villas/${v.id}/restore"><input type="hidden" name="_csrf" value="${esc(csrf)}"><button class="btn btn-sm" type="submit">Восстановить</button></form>
      <form method="post" action="/admin/villas/${v.id}/destroy" data-confirm="Удалить «${esc(v.title_ru)}» навсегда вместе со всеми фото? Отменить это действие будет нельзя."><input type="hidden" name="_csrf" value="${esc(csrf)}"><button class="btn btn-sm btn-danger" type="submit">Удалить навсегда</button></form>
    </div></article>`).join('')}</div>` : '<div class="empty-box"><h2>Корзина пуста</h2></div>'}`;
  return layout({ title: 'Корзина', csrf, active: 'trash', body, flash });
}

// ---------- Статьи ----------
function articlesList({ rows, csrf, flash }) {
  const body = `<header class="page-top"><div><h1>Статьи</h1><p class="muted">Полезные материалы о покупке, аренде и жизни на Бали. Указывайте автора и источники.</p></div><a class="btn btn-primary" href="/admin/articles/new">+ Новая статья</a></header>
  ${rows.length ? `<div class="vlist">${rows.map((a) => `<article class="vrow vrow-simple"><div class="vinfo"><a class="vtitle" href="/admin/articles/${a.id}">${esc(a.title_ru || 'Без названия')}</a><p class="muted small">${esc(a.author || 'автор не указан')} · обновлено ${formatDate(a.updated_at, 'ru', true)}</p></div><span class="pill pill-${a.status}">${a.status === 'published' ? 'Опубликована' : 'Черновик'}</span><div class="vact"><a class="btn btn-sm" href="/admin/articles/${a.id}">Изменить</a></div></article>`).join('')}</div>`
    : '<div class="empty-box"><h2>Статей пока нет</h2><p class="muted">Раздел «Статьи» появится в меню сайта после публикации первой статьи.</p><a class="btn btn-primary" href="/admin/articles/new">+ Новая статья</a></div>'}`;
  return layout({ title: 'Статьи', csrf, active: 'articles', body, flash });
}
function articleForm({ a, errors = {}, csrf, flash, isNew }) {
  const body = `<form method="post" action="${isNew ? '/admin/articles' : `/admin/articles/${a.id}`}" novalidate>
    <input type="hidden" name="_csrf" value="${esc(csrf)}">
    <header class="page-top"><div><p class="muted small"><a href="/admin/articles">← Все статьи</a></p><h1>${isNew ? 'Новая статья' : esc(a.title_ru)}</h1>
    ${!isNew ? `<p class="muted small">Создано ${formatDate(a.created_at, 'ru', true)} · обновлено ${formatDate(a.updated_at, 'ru', true)}</p>` : ''}</div></header>
    ${Object.keys(errors).length ? '<div class="flash flash-err" role="alert">Не сохранено: проверьте отмеченные поля.</div>' : ''}
    <div class="form-grid"><div class="form-main">
      <section class="panel">
        <div class="lang-tabs" role="tablist">${['ru', 'en', 'uk', 'id'].map((l, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-lang="${l}">${l.toUpperCase()}</button>`).join('')}</div>
        <div class="lang-pane" data-pane="ru">
          ${field('title_ru', 'Заголовок', a, errors, { req: true, max: 140 })}
          ${field('excerpt_ru', 'Анонс', a, errors, { type: 'textarea', max: 300, attrs: 'rows="2"' })}
          ${field('body_ru', 'Текст', a, errors, { type: 'textarea', attrs: 'rows="18"', hint: 'Пустая строка - абзац, «## » - подзаголовок, «- » - список, [текст](https://ссылка)' })}
        </div>
        <div class="lang-pane" data-pane="en" hidden>
          ${field('title_en', 'Title', a, errors, { max: 140 })}
          ${field('excerpt_en', 'Excerpt', a, errors, { type: 'textarea', max: 300, attrs: 'rows="2"' })}
          ${field('body_en', 'Body', a, errors, { type: 'textarea', attrs: 'rows="18"' })}
        </div>
        ${[['uk', 'Заголовок', 'Анонс', 'Текст'], ['id', 'Judul', 'Ringkasan', 'Isi']].map(([l, t1, t2, t3]) => `<div class="lang-pane" data-pane="${l}" hidden>
          ${field('title_' + l, t1, a, errors, { max: 140 })}
          ${field('excerpt_' + l, t2, a, errors, { type: 'textarea', max: 300, attrs: 'rows="2"' })}
          ${field('body_' + l, t3, a, errors, { type: 'textarea', attrs: 'rows="18"' })}
          <div class="row2">${field('seo_title_' + l, 'SEO title (' + l.toUpperCase() + ')', a, errors, { max: 70 })}${field('seo_desc_' + l, 'SEO description (' + l.toUpperCase() + ')', a, errors, { type: 'textarea', max: 170, attrs: 'rows="2"' })}</div>
        </div>`).join('')}
      </section>
      <section class="panel"><h2>Автор и источники</h2>
        ${field('author', 'Автор', a, errors, { req: true, hint: 'Имя автора показывается на странице статьи' })}
        ${field('sources', 'Источники', a, errors, { type: 'textarea', attrs: 'rows="4"', hint: 'По одному в строке: Название | https://ссылка' })}
      </section>
      <section class="panel"><h2>SEO</h2>
        <div class="fld"><label for="f_slug">URL</label><div class="slug"><span>/ru/stati/</span><input id="f_slug" name="slug" value="${esc(a.slug || '')}" placeholder="создастся из заголовка"></div></div>
        <div class="row2"><div>${field('seo_title_ru', 'SEO-заголовок (RU)', a, errors, { max: 70 })}${field('seo_desc_ru', 'SEO-описание (RU)', a, errors, { type: 'textarea', max: 170, attrs: 'rows="3"' })}</div>
        <div>${field('seo_title_en', 'SEO title (EN)', a, errors, { max: 70 })}${field('seo_desc_en', 'SEO description (EN)', a, errors, { type: 'textarea', max: 170, attrs: 'rows="3"' })}</div></div>
      </section>
    </div>
    <aside class="form-side"><div class="panel sticky"><h2>Публикация</h2>
      ${selectField('status', 'Статус', a, errors, [['draft', 'Черновик'], ['published', 'Опубликована']])}
      <button class="btn btn-primary btn-block" type="submit">Сохранить</button>
      ${!isNew && a.status === 'published' ? `<a class="btn btn-block btn-ghost" href="/ru/stati/${esc(a.slug)}/" target="_blank" rel="noopener">Открыть на сайте ↗</a>` : ''}
      ${!isNew ? `<hr><button class="btn btn-block btn-danger" type="submit" form="del-form">Удалить статью</button>` : ''}
    </div></aside></div>
  </form>
  ${!isNew ? `<form id="del-form" method="post" action="/admin/articles/${a.id}/delete" data-confirm="Удалить статью «${esc(a.title_ru)}» навсегда?"><input type="hidden" name="_csrf" value="${esc(csrf)}"></form>` : ''}`;
  return layout({ title: isNew ? 'Новая статья' : a.title_ru, csrf, active: 'articles', body, flash });
}

// ---------- FAQ ----------
function faqAdmin({ rows, csrf, flash }) {
  const item = (f) => `<form class="panel faq-item" method="post" action="${f.id ? `/admin/faq/${f.id}` : '/admin/faq'}">
    <input type="hidden" name="_csrf" value="${esc(csrf)}">
    <div class="row2"><div>${field('q_ru', 'Вопрос (RU)', f, {}, { req: true })}${field('a_ru', 'Ответ (RU)', f, {}, { type: 'textarea', attrs: 'rows="3"' })}</div>
    <div>${field('q_en', 'Question (EN)', f, {})}${field('a_en', 'Answer (EN)', f, {}, { type: 'textarea', attrs: 'rows="3"' })}</div></div>
    <details class="more-langs"${f.q_uk || f.q_id ? ' open' : ''}><summary>UK и ID</summary><div class="row2"><div>${field('q_uk', 'Питання (UK)', f, {})}${field('a_uk', 'Відповідь (UK)', f, {}, { type: 'textarea', attrs: 'rows="3"' })}</div>
    <div>${field('q_id', 'Pertanyaan (ID)', f, {})}${field('a_id', 'Jawaban (ID)', f, {}, { type: 'textarea', attrs: 'rows="3"' })}</div></div></details>
    <div class="faq-bar">
      <label class="check"><input type="checkbox" name="published" value="1"${f.published ? ' checked' : ''}><span>Показывать на сайте</span></label>
      <label class="fld inline"><span>Порядок</span><input name="position" inputmode="numeric" value="${esc(f.position ?? 0)}" size="3"></label>
      <button class="btn btn-primary btn-sm" type="submit">${f.id ? 'Сохранить' : 'Добавить вопрос'}</button>
      ${f.id ? `<button class="btn btn-sm btn-danger" type="submit" formaction="/admin/faq/${f.id}/delete" data-confirm-btn="Удалить этот вопрос?">Удалить</button>` : ''}
    </div></form>`;
  const body = `<header class="page-top"><div><h1>Частые вопросы</h1><p class="muted">Раздел «Вопросы» появится в меню сайта, когда хотя бы один вопрос отмечен для показа.</p></div></header>
    <h2 class="sub">Новый вопрос</h2>${item({ position: rows.length + 1 })}
    ${rows.length ? `<h2 class="sub">Опубликованные и черновики</h2>${rows.map(item).join('')}` : ''}`;
  return layout({ title: 'Вопросы', csrf, active: 'faq', body, flash });
}

// ---------- Настройки ----------
function settingsForm({ s, errors = {}, csrf, flash }) {
  const body = `<form method="post" action="/admin/settings" enctype="multipart/form-data" novalidate>
    <input type="hidden" name="_csrf" value="${esc(csrf)}">
    <header class="page-top"><div><h1>Настройки сайта</h1><p class="muted">Контакты используются во всех кнопках сайта. Пустые способы связи не показываются.</p></div></header>
    ${Object.keys(errors).length ? '<div class="flash flash-err" role="alert">Не сохранено: проверьте отмеченные поля.</div>' : ''}
    <section class="panel"><h2>Контакты</h2><div class="row3">
      ${field('whatsapp', 'WhatsApp', s, errors, { ph: '+62...', hint: 'Международный формат' })}
      ${field('telegram', 'Telegram', s, errors, { ph: '@username', hint: 'Имя пользователя или канала' })}
      ${field('email', 'Email', s, errors, { type: 'email' })}
    </div>
    ${field('office_address', 'Адрес офиса', s, errors, { hint: 'Показывается в «Контактах», «О нас» и внизу сайта со ссылкой на карту' })}
    </section>
    <section class="panel"><h2>О компании</h2>
      <p class="muted small">Текст для страницы «О нас». Пишите только подтверждённые факты о компании.</p>
      <div class="row2">${field('about_ru', 'О нас (RU)', s, errors, { type: 'textarea', attrs: 'rows="8"' })}${field('about_en', 'About (EN)', s, errors, { type: 'textarea', attrs: 'rows="8"' })}</div>
      <div class="row2">${field('about_uk', 'Про нас (UK)', s, errors, { type: 'textarea', attrs: 'rows="8"' })}${field('about_id', 'Tentang kami (ID)', s, errors, { type: 'textarea', attrs: 'rows="8"' })}</div>
    </section>
    <section class="panel"><h2>Основательница</h2>
      <p class="muted small">Фото и имя для страницы «О нас». Без фото страница показывает только текст.</p>
      <div class="row2">${field('founder_name_ru', 'Имя (RU)', s, errors, { hint: 'Можно оставить пустым' })}${field('founder_name_en', 'Name (EN)', s, errors)}</div>
      ${s.founder_image ? `<div class="hero-prev"><img src="${img.src(s.founder_image, 480)}" alt="" style="width:140px"><label class="check"><input type="checkbox" name="founder_remove" value="1"><span>Убрать фото</span></label></div>` : ''}
      <label class="drop small"><input type="file" name="founder" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"><span><b>Выбрать фото</b></span></label>
      ${errors.founder ? `<p class="hint"><span class="err">${esc(errors.founder)}</span></p>` : ''}
    </section>
    <section class="panel"><h2>Фото на главной</h2>
      <p class="muted small">Ваше или лицензированное фото Бали для первого экрана. Без фото показывается фирменная иллюстрация.</p>
      ${s.hero_image ? `<div class="hero-prev"><img src="${img.src(s.hero_image, 960)}" alt=""><label class="check"><input type="checkbox" name="hero_remove" value="1"><span>Убрать фото</span></label></div>` : ''}
      <label class="drop small"><input type="file" name="hero" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"><span><b>Выбрать фото</b></span></label>
      ${errors.hero ? `<p class="hint"><span class="err">${esc(errors.hero)}</span></p>` : ''}
    </section>
    <section class="panel"><h2>Адрес сайта</h2><p class="muted small">Используется в sitemap, canonical и ссылках в сообщениях. Задаётся переменной SITE_URL на сервере.</p><p><code>${esc(s.site_url)}</code></p></section>
    <div class="actions-bar"><button class="btn btn-primary" type="submit">Сохранить настройки</button></div>
  </form>`;
  return layout({ title: 'Настройки', csrf, active: 'settings', body, flash });
}

function passwordForm({ user, errors = {}, csrf, flash }) {
  const s = { user };
  const body = `<form method="post" action="/admin/password" novalidate>
    <input type="hidden" name="_csrf" value="${esc(csrf)}">
    <header class="page-top"><div><h1>Логин и пароль</h1><p class="muted">После смены пароля все входы на других устройствах закроются.</p></div></header>
    ${Object.keys(errors).length ? '<div class="flash flash-err" role="alert">Не сохранено: проверьте отмеченные поля.</div>' : ''}
    <section class="panel">
      ${field('current', 'Текущий пароль', {}, errors, { type: 'password', attrs: 'autocomplete="current-password"' })}
      ${field('user', 'Логин', s, errors, { attrs: 'autocomplete="username" maxlength="40"' })}
      <div class="row2">${field('password', 'Новый пароль', {}, errors, { type: 'password', hint: 'Не короче 10 символов', attrs: 'autocomplete="new-password"' })}${field('password2', 'Новый пароль ещё раз', {}, errors, { type: 'password', attrs: 'autocomplete="new-password"' })}</div>
    </section>
    <div class="actions-bar"><button class="btn btn-primary" type="submit">Сохранить</button></div>
  </form>`;
  return layout({ title: 'Пароль', csrf, active: 'password', body, flash });
}
module.exports = {
  passwordForm, layout, login, villasList, villaForm, trash, articlesList, articleForm, faqAdmin, settingsForm, flashBox, STATUS };
