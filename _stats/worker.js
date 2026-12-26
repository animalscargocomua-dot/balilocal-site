// BaliLocal's own visit counter: Cloudflare Worker "balilocal-stats" + D1 database "balilocal-stats" (binding DB).
// POST /v     the site reports a page view or another event (assets/count.js, list in _stats/README.md)
// GET  /rows   events of a period for /admin/stats/, only for people who can edit the site's GitHub repository
const SITE = 'https://gobalilocal.com';
const REPO = 'animalscargocomua-dot/balilocal-site';
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|python|curl|wget/i;
const CORS = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method === 'POST' && url.pathname === '/v') return hit(req, env, ctx);
    if (req.method === 'GET' && url.pathname === '/rows') return rows(req, env, url);
    return json({ error: 'not found' }, 404);
  }
};

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const baliDay = ts => new Date(ts + 8 * 3600e3).toISOString().slice(0, 10);

/* ---------- counting ---------- */
const seen = new Map();   // rough flood guard, per Worker instance
function flood(ip, now) {
  const minute = Math.floor(now / 60e3), s = seen.get(ip);
  if (!s || s.minute !== minute) { if (seen.size > 5000) seen.clear(); seen.set(ip, { minute, n: 1 }); return false; }
  return ++s.n > 60;
}

const KINDS = ['view', 'time', 'click', 'wa', 'tg', 'mail', 'form', 'rev'];
const text = (v, max) => String(v || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
function device(ua) {
  const k = [[/iPhone|iPod/, 'iPhone'], [/iPad/, 'iPad'], [/Android(?!.*Mobile)/, 'Android tablet'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/Linux|CrOS/, 'Linux']].find(([re]) => re.test(ua));
  return k ? k[1] : 'other';
}

function browser(ua) {
  const k = [[/Barcelona/, 'Threads'], [/Instagram/, 'Instagram'], [/FBAN|FBAV/, 'Facebook'], [/YaBrowser/, 'Яндекс Браузер'], [/Edg(e|A|iOS)?\//, 'Edge'], [/OPR|Opera/, 'Opera'],
    [/SamsungBrowser/, 'Samsung Internet'], [/MicroMessenger/, 'WeChat'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']].find(([re]) => re.test(ua));
  return k ? k[1] : 'other';
}

const DAY = 864e5, KEEP = 425 * DAY;   // rows older than 14 months are deleted
async function hit(req, env, ctx) {
  const done = (status = 204) => new Response(null, { status, headers: CORS }), ua = req.headers.get('User-Agent') || '', now = Date.now();
  if (req.headers.get('Origin') !== SITE || !ua || BOT.test(ua) || flood(req.headers.get('CF-Connecting-IP') || '', now)) return done();
  let e;
  try { const body = await req.text(); if (body.length > 4000) return done(); e = JSON.parse(body); } catch { return done(); }
  const id = /^[a-z0-9-]{8,40}$/;
  if (!e || !KINDS.includes(e.kind) || !id.test(e.uid) || !id.test(e.sid) || typeof e.path !== 'string' || !/^\/[\w\-./%]{0,199}$/.test(e.path)) return done();
  const ts = now - Math.min(DAY, Math.max(0, +e.age || 0)), [channel, src] = source(e, ua);
  const row = {
    eid: id.test(e.eid) ? e.eid : crypto.randomUUID(), ts, day: baliDay(ts), kind: e.kind, uid: e.uid, sid: e.sid, path: e.path.replace(/index\.html$/, ''),
    channel, src, ref: host(e.ref), utm: text(e.utm, 80), medium: text(e.medium, 80), campaign: text(e.campaign, 80), term: text(e.term, 80), content: text(e.content, 80),
    target: text(e.target, 200), label: text(e.label, 100), place: text(e.place, 100), val: Math.min(1800, Math.max(0, Math.round(+e.val || 0))),
    country: text(req.cf && req.cf.country, 2), device: device(ua), browser: browser(ua)
  };
  const cols = Object.keys(row);
  // the same event sent twice after a lost answer is stored once (unique eid)
  try { await env.DB.prepare(`INSERT OR IGNORE INTO hits (${cols}) VALUES (${cols.map(() => '?')})`).bind(...Object.values(row)).run(); } catch { return done(503); }
  if (Math.random() < .01) ctx.waitUntil(env.DB.prepare('DELETE FROM hits WHERE ts < ?').bind(now - KEEP).run());
  return done();
}

/* ---------- where from: [channel, name]. Only exact host names and marks, no guessing ---------- */
const SOURCES = {
  ai: { ChatGPT: 'chatgpt.com openai.com com.openai.chatgpt chatgpt openai', Claude: 'claude.ai claude', Perplexity: 'perplexity.ai perplexity', Gemini: 'gemini.google.com bard.google.com gemini',
    Copilot: 'copilot.microsoft.com copilot.com copilot', Grok: 'grok.com x.ai grok', DeepSeek: 'deepseek.com deepseek', 'Meta AI': 'meta.ai', Mistral: 'mistral.ai', Poe: 'poe.com', 'You.com': 'you.com',
    Phind: 'phind.com', 'Алиса': 'alice.yandex.ru', GigaChat: 'giga.chat gigachat.ru', Kimi: 'kimi.com moonshot.cn', Qwen: 'qwen.ai', Doubao: 'doubao.com', Genspark: 'genspark.ai', Felo: 'felo.ai', 'Duck.ai': 'duck.ai' },
  email: { Gmail: 'mail.google.com com.google.android.gm', Outlook: 'outlook.live.com outlook.office.com', 'Яндекс Почта': 'mail.yandex.ru', 'Mail.ru': 'e.mail.ru' },
  search: { Google: 'com.google.android.googlequicksearchbox google', Bing: 'bing.com bing', 'Яндекс': 'ya.ru yandex', DuckDuckGo: 'duckduckgo.com', Baidu: 'baidu.com', Yahoo: 'search.yahoo.com', Ecosia: 'ecosia.org', Brave: 'search.brave.com', Naver: 'naver.com' },
  social: { Threads: 'threads.net threads.com threads', Instagram: 'instagram.com instagram ig', Facebook: 'facebook.com fb.com fb.me facebook fb', TikTok: 'tiktok.com tiktok', YouTube: 'youtube.com youtu.be youtube', Reddit: 'reddit.com reddit',
    VK: 'vk.com vk.ru vk', X: 'x.com twitter.com t.co twitter', LinkedIn: 'linkedin.com lnkd.in linkedin', Pinterest: 'pinterest.com pinterest', Quora: 'quora.com quora' },
  messenger: { Telegram: 't.me telegram.org telegram.me org.telegram.messenger telegram', WhatsApp: 'wa.me whatsapp.com com.whatsapp whatsapp' }
};
const host = v => text(v, 100).toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9.\-_]/g, '');
function known(v) {
  if (!v) return null;
  for (const [channel, list] of Object.entries(SOURCES)) for (const [name, marks] of Object.entries(list))
    if (marks.split(' ').some(m => v === m || (m.includes('.') && v.endsWith('.' + m)))) return [channel, name];
  if (/^google(\.[a-z]{2,3}){1,2}$/.test(v)) return ['search', 'Google'];
  if (/^yandex\.[a-z.]{2,6}$/.test(v)) return ['search', 'Яндекс'];
  return null;
}
function source(e, ua) {
  const utm = host(e.utm), ref = host(e.ref), hit = known(utm) || (!utm && known(ref)) || null;
  const ad = { google: 'Google Ads', yandex: 'Яндекс Директ', bing: 'Microsoft Ads', tiktok: 'TikTok Ads' }[e.ad];
  if (ad) return ['ads', ad];
  if (/^(cpc|ppc|cpm|paid.*|ads?|banner|display)$/i.test(e.medium || '')) return ['ads', hit ? hit[1] : utm || ref];
  if (hit) return hit;
  if (/^e-?mail$/i.test(e.medium || '')) return ['email', utm || 'email'];
  if (utm) return ['campaign', utm];
  if (ref) return ['referral', ref];
  // in-app browsers often send no referrer, but name themselves
  const app = /Barcelona/.test(ua) ? 'Threads' : /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV/.test(ua) ? 'Facebook' : '';
  return app ? ['social', app] : ['direct', ''];
}

/* ---------- figures for the owner ---------- */
const owners = new Map();   // sha-256 of a token -> when to ask GitHub again
async function isOwner(req) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!/^[\w-]{20,400}$/.test(token)) return false;
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (owners.get(hash) > Date.now()) return true;
  const r = await fetch('https://api.github.com/repos/' + REPO, { headers: { Authorization: 'Bearer ' + token, 'User-Agent': 'balilocal-stats', Accept: 'application/vnd.github+json' } });
  if (r.status !== 200) { if (r.status === 401 || r.status === 404) return false; throw new Error('github ' + r.status); }
  const repo = await r.json();
  if (!repo.permissions || repo.permissions.push !== true) return false;
  if (owners.size > 100) owners.clear();
  owners.set(hash, Date.now() + 5 * 60e3);
  return true;
}

async function refuse(req) {
  try { return await isOwner(req) ? null : json({ error: 'sign in' }, 401); } catch { return json({ error: 'github' }, 503); }
}
// Everything the page needs for a period: each visit that touched it, row by row, 4000 rows at a time (?after= the last id).
// The page itself adds the figures up. people: when each visitor was first seen and how many visits they made before the period.
const COLS = 'id, ts, kind, uid, sid, path, channel, src, ref, utm, medium, campaign, term, content, target, label, place, val, country, device, browser', PAGE = 4000;
async function rows(req, env, url) {
  const no = await refuse(req);
  if (no) return no;
  const from = url.searchParams.get('from') || '', to = url.searchParams.get('to') || '', after = parseInt(url.searchParams.get('after'), 10) || 0, iso = /^\d{4}-\d\d-\d\d$/;
  if (!iso.test(from) || !iso.test(to)) return json({ error: 'dates' }, 400);
  const list = await env.DB.prepare(`SELECT ${COLS} FROM hits WHERE id > ? AND sid IN (SELECT sid FROM hits WHERE day BETWEEN ? AND ?) ORDER BY id LIMIT ?`).bind(after, from, to, PAGE).raw();
  const out = { cols: COLS.split(', '), rows: list, more: list.length === PAGE };
  if (!after) {
    out.people = await env.DB.prepare('SELECT uid, MIN(ts), COUNT(DISTINCT CASE WHEN day < ? THEN sid END) FROM hits WHERE uid IN (SELECT uid FROM hits WHERE day BETWEEN ? AND ?) GROUP BY uid').bind(from, from, to).raw();
    out.since = await env.DB.prepare("SELECT MIN(day) day, (SELECT MIN(day) FROM hits WHERE device <> '') detail, (SELECT MIN(day) FROM hits WHERE eid <> '') whole FROM hits").first();
  }
  return json(out);
}
