'use strict';
// Фото: браузер админки уменьшает снимок до 3 размеров WebP (это заодно удаляет EXIF и GPS),
// сервер проверяет каждый файл и хранит его в базе Durable Object.
const { db } = require('./db');

const SIZES = [480, 960, 1600];
const MAX_PART = 1900 * 1024; // предел строки SQLite в Cloudflare - 2 МБ

function u8(buf) { return buf instanceof Uint8Array ? buf : new Uint8Array(buf); }
function str(b, o, n) { return String.fromCharCode(...b.subarray(o, o + n)); }

// Разбор заголовка WebP: проверка формата, размеров и отсутствия метаданных
function webpInfo(buf) {
  const b = u8(buf);
  if (b.length < 30 || str(b, 0, 4) !== 'RIFF' || str(b, 8, 4) !== 'WEBP') throw new Error('Файл не является изображением WebP');
  const chunk = str(b, 12, 4);
  let w, h;
  if (chunk === 'VP8 ') {
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) throw new Error('Повреждённый WebP');
    w = (b[26] | (b[27] << 8)) & 0x3fff; h = (b[28] | (b[29] << 8)) & 0x3fff;
  } else if (chunk === 'VP8L') {
    if (b[20] !== 0x2f) throw new Error('Повреждённый WebP');
    const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    w = (bits & 0x3fff) + 1; h = ((bits >>> 14) & 0x3fff) + 1;
  } else if (chunk === 'VP8X') {
    const flags = b[20];
    if (flags & 0x08 || flags & 0x04) throw new Error('В файле остались метаданные');
    w = 1 + (b[24] | (b[25] << 8) | (b[26] << 16)); h = 1 + (b[27] | (b[28] << 8) | (b[29] << 16));
  } else throw new Error('Неподдерживаемый WebP');
  // Дополнительно: ищем блоки EXIF/XMP в любом месте
  for (let o = 12; o + 8 <= b.length;) {
    const id = str(b, o, 4); const size = b[o + 4] | (b[o + 5] << 8) | (b[o + 6] << 16) | (b[o + 7] << 24);
    if (id === 'EXIF' || id === 'XMP ') throw new Error('В файле остались метаданные');
    if (size < 0) break;
    o += 8 + size + (size & 1);
  }
  return { width: w, height: h };
}

// JPEG (если браузер не умеет WebP, как Safari): размеры из SOF, отказ при наличии EXIF/XMP
function jpegInfo(buf) {
  const b = u8(buf);
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error('Файл не является изображением');
  let o = 2;
  while (o + 4 < b.length) {
    if (b[o] !== 0xff) throw new Error('Повреждённый JPEG');
    const m = b[o + 1];
    if (m === 0xd9 || m === 0xda) break;
    const len = (b[o + 2] << 8) | b[o + 3];
    if (m === 0xe1) throw new Error('В файле остались метаданные');
    if ((m >= 0xc0 && m <= 0xc3) || (m >= 0xc5 && m <= 0xc7) || (m >= 0xc9 && m <= 0xcb) || (m >= 0xcd && m <= 0xcf)) {
      return { height: (b[o + 5] << 8) | b[o + 6], width: (b[o + 7] << 8) | b[o + 8], type: 'image/jpeg' };
    }
    o += 2 + len;
  }
  throw new Error('Повреждённый JPEG');
}
function imageInfo(buf) {
  const b = u8(buf);
  if (b[0] === 0xff && b[1] === 0xd8) return jpegInfo(b);
  return { ...webpInfo(b), type: 'image/webp' };
}

function randomBase() {
  const a = new Uint8Array(10); crypto.getRandomValues(a);
  return [...a].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// parts: { 480: ArrayBuffer, 960: ArrayBuffer, 1600: ArrayBuffer }
async function processUpload(parts) {
  const infos = {};
  for (const w of SIZES) {
    const p = parts[w];
    if (!p || !p.byteLength) throw new Error('Не хватает уменьшенных копий фото. Обновите страницу админки.');
    if (p.byteLength > MAX_PART) throw new Error('Фото слишком тяжёлое даже после сжатия');
    infos[w] = imageInfo(p);
    if (infos[w].width > w + 2) throw new Error('Неверный размер уменьшенной копии');
  }
  const big = infos[1600];
  if (big.width < 600 && big.height < 600) throw new Error('Фото слишком маленькое: нужно минимум 600×400');
  if (Math.min(big.width, big.height) < 400) throw new Error('Фото слишком маленькое: нужно минимум 600×400');
  const base = randomBase();
  const ins = db.prepare('INSERT INTO media (key, data) VALUES (?, ?)');
  for (const w of SIZES) ins.run(`${base}-${w}.webp`, parts[w]);
  return { file: base, width: big.width, height: big.height };
}

// Собирает части из формы: prefix_480, prefix_960, prefix_1600
async function partsFromForm(form, prefix) {
  const out = {};
  for (const w of SIZES) {
    const f = form && form.get(`${prefix}_${w}`);
    if (f && typeof f !== 'string') out[w] = await f.arrayBuffer();
  }
  return Object.keys(out).length ? out : null;
}

function removeFiles(base) {
  db.prepare('DELETE FROM media WHERE key IN (?, ?, ?)').run(...SIZES.map((w) => `${base}-${w}.webp`));
}

function getMedia(key) {
  const r = db.prepare('SELECT data FROM media WHERE key = ?').get(key);
  return r ? r.data : null;
}

function putRaw(key, data) { db.prepare('INSERT OR REPLACE INTO media (key, data) VALUES (?, ?)').run(key, data); }

function src(base, w = 960) { return `/media/${base}-${w}.webp`; }
function srcset(base) { return SIZES.map((w) => `/media/${base}-${w}.webp ${w}w`).join(', '); }

module.exports = { imageInfo, processUpload, partsFromForm, removeFiles, getMedia, putRaw, src, srcset, SIZES, MAX_BYTES: 15 * 1024 * 1024, webpInfo };
