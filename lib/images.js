'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const sharp = require('sharp');
const { DATA_DIR } = require('./db');

const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const SIZES = [480, 960, 1600];
const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED = new Set(['jpeg', 'png', 'webp', 'avif', 'heif']);

// Проверяет реальное содержимое файла (а не только расширение),
// поворачивает по EXIF, удаляет метаданные (в т.ч. GPS) и сохраняет 3 размера в WebP.
async function processUpload(buffer) {
  if (!buffer || buffer.length === 0) throw new Error('Пустой файл');
  if (buffer.length > MAX_BYTES) throw new Error('Файл больше 15 МБ');
  let meta;
  try { meta = await sharp(buffer, { failOn: 'error' }).metadata(); } catch { throw new Error('Это не изображение или файл повреждён'); }
  if (!ALLOWED.has(meta.format)) throw new Error('Поддерживаются JPG, PNG, WebP, AVIF, HEIC');
  if ((meta.width || 0) < 600 || (meta.height || 0) < 400) throw new Error('Фото слишком маленькое: нужно минимум 600×400');
  if ((meta.width || 0) * (meta.height || 0) > 80e6) throw new Error('Слишком большое разрешение');

  const base = crypto.randomBytes(10).toString('hex');
  const img = sharp(buffer).rotate();
  const { width, height } = await img.clone().toBuffer({ resolveWithObject: true }).then((r) => r.info);
  for (const w of SIZES) {
    await img.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(UPLOAD_DIR, `${base}-${w}.webp`));
  }
  return { file: base, width, height };
}

function removeFiles(base) {
  for (const w of SIZES) fs.rm(path.join(UPLOAD_DIR, `${base}-${w}.webp`), { force: true }, () => {});
}

function src(base, w = 960) { return `/media/${base}-${w}.webp`; }
function srcset(base) { return SIZES.map((w) => `/media/${base}-${w}.webp ${w}w`).join(', '); }

module.exports = { processUpload, removeFiles, src, srcset, UPLOAD_DIR, MAX_BYTES };
