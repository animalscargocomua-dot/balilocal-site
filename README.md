# BaliLocal — gobalilocal.com

Многостраничный статический сайт на русском, английском, украинском, индонезийском, турецком и китайском (упрощённом). Страницы генерирует `_build/build.py` из:
- `data/services.json` — услуги, цены, шаги, вопросы (RU и EN);
- `data/site.json` — бренд, WhatsApp и Telegram, аналитика;
- `_build/guides_content.py` — тексты статей; `_build/guides_zh.py` — статьи на китайском; `_build/guides_tr.py` — на турецком;
- `_build/guides_more/<язык>.txt` — остальные статьи до полного набора на 6 языках (формат описан в `_build/guides_more.py`). Новая тема = текст на всех шести языках;
- `_build/usdt_content.py` (EN, RU) и `_build/usdt_more.py` (UK, ID, TR, ZH) — страница обмена USDT, вместе с текстами калькулятора;
- `_build/news_content.py` — новости (`/news/<slug>/` на 6 языках, у каждого свой текст, только факты с источником).

Дизайн: `assets/site.css`, поведение (меню, появление блоков): `assets/site.js`, фото: `assets/photos/`.

## Как обновлять
- Через админку `/admin/` (Sveltia CMS): сохранение меняет `data/*.json`, GitHub Actions (`.github/workflows/build.yml`) сам пересобирает страницы и публикует.
- Вручную: `python3 _build/build.py` из корня, затем commit и push.

## Адреса
Главный язык — английский (в корне). Остальные языки в папках: `/ru/`, `/uk/`, `/id/`, `/tr/`, `/zh/`. Разделы везде одинаковые: `/license/`, `/services/`, `/about/`, `/faq/`, `/contact/`, `/guides/` (статьи: `/guides/<slug>/`).
Со старых адресов (`/prava/`, `/voprosy/`, `/en/...`, `/guides/*.html` и т.д.) стоят страницы-переадресации, их создаёт `build.py` (словарь `OLD`).

Тексты страниц пишутся в `_build/build.py` как `tr("по-русски", "in English")`; украинский, индонезийский, турецкий и китайский берутся из `_build/i18n.json` по русскому тексту. У каждого языка свой текст, не перевод.

## Своя статистика

Счётчик `assets/count.js`, выбор посетителя `assets/choice.js`, сервер `_stats/worker.js`, отчёты `/admin/stats/`, цели `data/stats.json`. События, источники, цели и настройка: `_stats/README.md`.
