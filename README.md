# BaliLocal — gobalilocal.com

Многостраничный статический сайт на русском, английском, украинском и индонезийском. Страницы генерирует `_build/build.py` из:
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
UK: `/uk/`, `/uk/prava/`, `/uk/posluhy/`, `/uk/pro-nas/`, `/uk/pytannia/`, `/uk/kontakty/`, `/guides/index-uk.html`.
ID: `/id/`, `/id/sim/`, `/id/layanan/`, `/id/tentang/`, `/id/faq/`, `/id/kontak/`, `/guides/index-id.html`.

Тексты страниц пишутся в `_build/build.py` как `tr("по-русски", "in English")`; украинский и индонезийский берутся из `_build/i18n.json` по русскому тексту.
