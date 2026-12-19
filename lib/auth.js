'use strict';
const nodeCrypto = require('node:crypto');
const { db } = require('./db');

const COOKIE = 'bl_sid';
const SESSION_TTL = 1000 * 60 * 60 * 12; // 12 часов

// Формат хеша: pbkdf2$<итерации>$<salt hex>$<hash hex> (PBKDF2-SHA256 через Web Crypto)
const ITER = 100000;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
async function derive(password, salt, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${hex(salt)}$${hex(await derive(password, salt, ITER))}`;
}
async function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const [kind, iter, saltHex, hashHex] = stored.split('$');
  if (kind !== 'pbkdf2' || !saltHex || !hashHex) return false;
  const actual = await derive(password, unhex(saltHex), Number(iter) || ITER);
  const expected = unhex(hashHex);
  return actual.length === expected.length && nodeCrypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}

function sha(s) { return nodeCrypto.createHash('sha256').update(s).digest('hex'); }

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function cookieAttrs(req) {
  const secure = req.secure;
  return `Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}

function createSession(res, req) {
  const token = nodeCrypto.randomBytes(32).toString('base64url');
  const csrf = nodeCrypto.randomBytes(24).toString('base64url');
  const now = Date.now();
  db.prepare('INSERT INTO sessions (token_hash, csrf, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(sha(token), csrf, now, now + SESSION_TTL);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; ${cookieAttrs(req)}; Max-Age=${SESSION_TTL / 1000}`);
}

function destroyAllSessions() { db.prepare('DELETE FROM sessions').run(); }
function destroySession(req, res) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
  res.setHeader('Set-Cookie', `${COOKIE}=; ${cookieAttrs(req)}; Max-Age=0`);
}

function loadSession(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const row = db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(sha(token));
  if (!row || row.expires_at < Date.now()) return null;
  return row;
}

// Ограничение попыток входа: 5 неудач за 15 минут с одного IP.
const attempts = new Map();
function loginAllowed(ip) {
  const a = attempts.get(ip);
  if (!a) return true;
  if (Date.now() - a.first > 15 * 60 * 1000) { attempts.delete(ip); return true; }
  return a.count < 5;
}
function loginFailed(ip) {
  const a = attempts.get(ip);
  if (!a || Date.now() - a.first > 15 * 60 * 1000) attempts.set(ip, { count: 1, first: Date.now() });
  else a.count++;
}
function loginSucceeded(ip) { attempts.delete(ip); }

// Логин и хеш пароля: в отдельной таблице базы (меняются в админке), при первом запуске берутся из секретов Cloudflare
function creds() {
  const get = (k) => (db.prepare('SELECT value FROM admin_secrets WHERE key = ?').get(k) || {}).value;
  return { user: get('user') || process.env.ADMIN_USER || '', hash: get('hash') || process.env.ADMIN_PASSWORD_HASH || '' };
}
function setCreds(user, hash) {
  const up = db.prepare('INSERT INTO admin_secrets (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  up.run('user', user); up.run('hash', hash);
}
function credentialsConfigured() { const c = creds(); return Boolean(c.user && c.hash); }

async function checkCredentials(user, password) {
  const c = creds();
  if (!c.user || !c.hash) return false;
  const userOk = typeof user === 'string' && user.length === c.user.length &&
    nodeCrypto.timingSafeEqual(Buffer.from(user), Buffer.from(c.user));
  const passOk = typeof password === 'string' && password.length <= 200 && await verifyPassword(password, c.hash);
  return userOk && passOk;
}

function requireSession(req, res, next) {
  const s = loadSession(req);
  if (!s) {
    if (req.method === 'GET') return res.redirect('/admin/login?next=' + encodeURIComponent(req.originalUrl));
    return res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
  }
  req.session = s;
  res.locals.csrf = s.csrf;
  next();
}
function checkCsrf(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const sent = (req.body && req.body._csrf) || req.get('x-csrf-token');
  if (!sent || !req.session || sent.length !== req.session.csrf.length ||
      !nodeCrypto.timingSafeEqual(Buffer.from(sent), Buffer.from(req.session.csrf))) {
    return res.status(403).send('Неверный токен безопасности. Обновите страницу и повторите.');
  }
  next();
}
function requireAdmin(req, res, next) {
  requireSession(req, res, () => checkCsrf(req, res, next));
}

module.exports = {
  hashPassword, verifyPassword, destroyAllSessions, creds, setCreds, createSession, destroySession, loadSession,
  requireAdmin, requireSession, checkCsrf, loginAllowed, loginFailed, loginSucceeded, checkCredentials, credentialsConfigured,
};
