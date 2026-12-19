# BaliLocal — gobalilocal.com

Многостраничный статический сайт на русском и английском. Страницы генерирует `_build/build.py` из:
- `data/services.json` — услуги, цены, шаги, вопросы (RU и EN);
- `data/site.json` — бренд, WhatsApp и Telegram, аналитика;
- `_build/guides_content.py` — тексты статей.

Дизайн: `assets/site.css`, поведение (меню, появление блоков): `assets/site.js`, фото: `assets/photos/`.

## Как обновлять
- Через админку `/admin/` (Sveltia CMS): сохранение меняет `data/*.json`, GitHub Actions (`.github/workflows/build.yml`) сам пересобирает страницы и публикует.
- Вручную: `python3 _build/build.py` из корня, затем commit и push.

## Адреса
RU: `/`, `/prava/`, `/uslugi/`, `/o-nas/`, `/voprosy/`, `/kontakty/`, `/guides/`.
EN: `/en/`, `/en/prava/`, `/en/services/`, `/en/about/`, `/en/faq/`, `/en/contact/`, `/guides/index-en.html`.
