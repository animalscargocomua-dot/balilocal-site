'use strict';
const crypto = require('crypto');
const { db } = require('./db');

const COOKIE = 'bl_sid';
const SESSION_TTL = 1000 * 60 * 60 * 12; // 12 часов

// Формат хеша: scrypt$<salt hex>$<hash hex>
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const [kind, saltHex, hashHex] = stored.split('$');
  if (kind !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, actual);
}

function sha(s) { return crypto.createHash('sha256').update(s).digest('hex'); }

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
  const secure = process.env.NODE_ENV === 'production' || req.secure;
  return `Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}

function createSession(res, req) {
  const token = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(24).toString('base64url');
  const now = Date.now();
  db.prepare('INSERT INTO sessions (token_hash, csrf, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(sha(token), csrf, now, now + SESSION_TTL);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; ${cookieAttrs(req)}; Max-Age=${SESSION_TTL / 1000}`);
}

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

function credentialsConfigured() {
  return Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASSWORD_HASH);
}

function checkCredentials(user, password) {
  if (!credentialsConfigured()) return false;
  const userOk = typeof user === 'string' &&
    user.length === process.env.ADMIN_USER.length &&
    crypto.timingSafeEqual(Buffer.from(user), Buffer.from(process.env.ADMIN_USER));
  const passOk = typeof password === 'string' && verifyPassword(password, process.env.ADMIN_PASSWORD_HASH);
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
      !crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(req.session.csrf))) {
    return res.status(403).send('Неверный токен безопасности. Обновите страницу и повторите.');
  }
  next();
}
function requireAdmin(req, res, next) {
  requireSession(req, res, () => checkCsrf(req, res, next));
}

module.exports = {
  hashPassword, verifyPassword, createSession, destroySession, loadSession,
  requireAdmin, requireSession, checkCsrf, loginAllowed, loginFailed, loginSucceeded, checkCredentials, credentialsConfigured,
};
