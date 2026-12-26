# BaliLocal — gobalilocal.com

Многостраничный статический сайт на русском, английском, украинском, индонезийском, турецком и китайском (упрощённом). Страницы генерирует `_build/build.py` из:
- `data/services.json` — услуги, цены, шаги, вопросы (RU и EN);
- `data/site.json` — бренд, WhatsApp и Telegram, аналитика;
- `_build/guides_content.py` — тексты статей; `_build/guides_zh.py` — статьи на китайском; `_build/guides_tr.py` — на турецком;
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

- `assets/count.js` на каждой странице отправляет просмотры и нажатия на ссылки и кнопки на `api.gobalilocal.com`.
- `_stats/worker.js`: Cloudflare Worker `balilocal-stats`, база D1 `balilocal-stats` (привязка `DB`, таблица в `_stats/schema.sql`). Сам не обновляется: после правки вставить код в Cloudflare, Workers, `balilocal-stats`, Edit code, Deploy.
- `/admin/stats/`: страница для владельца. Общие итоги (`/stats`) и отдельные визиты по шагам (`/visits`). IP не сохраняется, только страна и тип устройства. Пускает по входу в админку: Worker спрашивает у GitHub, может ли человек менять этот репозиторий.
