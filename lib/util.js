'use strict';
const LOC = { ru: 'ru-RU', en: 'en-US', uk: 'uk-UA', id: 'id-ID' };
const DLOC = { ru: 'ru-RU', en: 'en-GB', uk: 'uk-UA', id: 'id-ID' };

function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const TR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', і: 'i', ї: 'yi', є: 'ye', ґ: 'g',
};
function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .split('').map((c) => (TR[c] !== undefined ? TR[c] : c)).join('')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// Простая разметка для описаний и статей:
// пустая строка - новый абзац, "## " - подзаголовок, "- " - список, **жирный**, [текст](https://...)
function inline(s) {
  let out = esc(s);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`);
  return out;
}
function richText(src) {
  if (!src) return '';
  const blocks = String(src).replace(/\r/g, '').split(/\n{2,}/);
  return blocks.map((b) => {
    const lines = b.split('\n').filter((l) => l.trim() !== '');
    if (!lines.length) return '';
    if (lines[0].startsWith('## ')) {
      const rest = lines.slice(1).join('\n');
      return `<h2>${inline(lines[0].slice(3))}</h2>` + (rest ? richText(rest) : '');
    }
    if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
      return '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*[-•]\s+/, ''))}</li>`).join('') + '</ul>';
    }
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
}
function plain(src, max = 160) {
  const t = String(src || '').replace(/[#*\[\]()]/g, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
}

function formatPrice(amount, currency, lang) {
  if (amount === null || amount === undefined || amount === '') return '';
  try {
    return new Intl.NumberFormat(LOC[lang] || 'ru-RU', {
      style: 'currency', currency, maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}
function formatNum(n, lang) {
  return new Intl.NumberFormat(LOC[lang] || 'ru-RU', { maximumFractionDigits: 1 }).format(n);
}
function formatDate(sqlDate, lang, withTime = false) {
  if (!sqlDate) return '';
  const d = new Date(sqlDate.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString(DLOC[lang] || 'ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' } : { timeZone: 'Asia/Makassar' }),
  });
}

function digits(phone) { return String(phone || '').replace(/[^\d]/g, ''); }
function tgHandle(v) {
  return String(v || '').trim().replace(/^https?:\/\/t\.me\//, '').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '');
}

module.exports = { esc, slugify, richText, plain, formatPrice, formatNum, formatDate, digits, tgHandle };
