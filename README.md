# BaliLuxRealty / BaliLocal - версия для Cloudflare

Сайт и админка работают бесплатно на Cloudflare Workers:
- весь сайт внутри одного Durable Object со встроенной SQLite (объявления, статьи, вопросы, настройки, фото);
- фото сжимает браузер админки (3 размера, без EXIF/GPS), сервер проверяет файлы;
- пароль админки: PBKDF2, меняется в админке (раздел «Пароль»).

Выкладка: `npm run deploy` (нужны CLOUDFLARE_API_TOKEN и CLOUDFLARE_ACCOUNT_ID).
Шрифты при сборке берутся из пакетов @fontsource (см. scripts-build.js).
