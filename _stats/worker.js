// BaliLocal's own visit counter: Cloudflare Worker "balilocal-stats" + D1 database "balilocal-stats" (binding DB).
// POST /v     the site reports a page view or a tapped link or button (assets/count.js)
// GET  /stats  totals for /admin/stats/, GET /visits single visits step by step;
//              both only for people who can edit the site's GitHub repository
const SITE = 'https://gobalilocal.com';
const REPO = 'animalscargocomua-dot/balilocal-site';
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|python|curl|wget/i;
const CORS = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method === 'POST' && url.pathname === '/v') return hit(req, env, ctx);
    if (req.method === 'GET' && url.pathname === '/stats') return stats(req, env, url);
    if (req.method === 'GET' && url.pathname === '/visits') return visits(req, env, url);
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

const KINDS = ['view', 'wa', 'tg', 'rev', 'click'];   // rev: the riding school's Google reviews
const text = (v, max) => String(v || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
function device(ua) {
  const k = [[/iPhone|iPod/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/Linux|CrOS/, 'Linux']].find(([re]) => re.test(ua));
  return k ? k[1] : 'other';
}

async function hit(req, env, ctx) {
  const done = new Response(null, { status: 204, headers: CORS }), ua = req.headers.get('User-Agent') || '', now = Date.now();
  if (req.headers.get('Origin') !== SITE || !ua || BOT.test(ua) || flood(req.headers.get('CF-Connecting-IP') || '', now)) return done;
  let e;
  try { const body = await req.text(); if (body.length > 3000) return done; e = JSON.parse(body); } catch { return done; }
  const id = /^[a-z0-9-]{8,40}$/;
  if (!e || !KINDS.includes(e.kind) || !id.test(e.uid) || !id.test(e.sid) || typeof e.path !== 'string' || !/^\/[\w\-./%]{0,199}$/.test(e.path)) return done;
  const path = e.path.replace(/index\.html$/, '');
  ctx.waitUntil(env.DB.prepare('INSERT INTO hits (ts, day, kind, uid, sid, path, src, target, label, place, tag, country, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(now, baliDay(now), e.kind, e.uid, e.sid, path, source(String(e.utm || ''), String(e.ref || ''), ua),
      text(e.target, 200), text(e.label, 100), text(e.place, 100), text(e.tag, 150), text(req.cf && req.cf.country, 2), device(ua)).run());
  return done;
}

const KNOWN = [
  [/chatgpt|openai/, 'ChatGPT'], [/perplexity/, 'Perplexity'], [/gemini\.google/, 'Gemini'], [/copilot/, 'Copilot'], [/claude\.ai/, 'Claude'],
  [/(^|\.)threads\.(net|com)$|^threads$/, 'Threads'], [/instagram|^ig$/, 'Instagram'], [/facebook|^fb$|(^|\.)fb\.(com|me)$/, 'Facebook'],
  [/(^|\.)t\.me$|telegram/, 'Telegram'], [/whatsapp|(^|\.)wa\.me$/, 'WhatsApp'], [/tiktok/, 'TikTok'], [/youtube|youtu\.be/, 'YouTube'], [/reddit/, 'Reddit'],
  [/(^|\.)vk\.(com|ru)$/, 'VK'], [/(^|\.)(x|twitter)\.com$|^t\.co$/, 'X'], [/(^|\.)google\.[a-z.]+$|quicksearchbox|^google$/, 'Google'],
  [/(^|\.)bing\.com$|^bing$/, 'Bing'], [/(^|\.)(yandex\.[a-z.]+|ya\.ru)$|^yandex$/, 'Яндекс'], [/duckduckgo/, 'DuckDuckGo'], [/baidu/, 'Baidu'], [/yahoo/, 'Yahoo']
];
function source(utm, ref, ua) {
  const clean = s => s.toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9.\-_]/g, '').slice(0, 60);
  for (const s of [clean(utm), clean(ref)]) {
    if (!s) continue;
    const k = KNOWN.find(([re]) => re.test(s));
    return k ? k[1] : s;
  }
  // in-app browsers often send no referrer, but name themselves
  if (/Barcelona/.test(ua)) return 'Threads';
  if (/Instagram/.test(ua)) return 'Instagram';
  if (/FBAN|FBAV/.test(ua)) return 'Facebook';
  return '';
}

/* ---------- figures for the owner ---------- */
const known = new Map();   // sha-256 of a token -> when to ask GitHub again
async function isOwner(req) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!/^[\w-]{20,400}$/.test(token)) return false;
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (known.get(hash) > Date.now()) return true;
  const r = await fetch('https://api.github.com/repos/' + REPO, { headers: { Authorization: 'Bearer ' + token, 'User-Agent': 'balilocal-stats', Accept: 'application/vnd.github+json' } });
  if (r.status !== 200) { if (r.status === 401 || r.status === 404) return false; throw new Error('github ' + r.status); }
  const repo = await r.json();
  if (!repo.permissions || repo.permissions.push !== true) return false;
  if (known.size > 100) known.clear();
  known.set(hash, Date.now() + 5 * 60e3);
  return true;
}

async function refuse(req) {
  try { return await isOwner(req) ? null : json({ error: 'sign in' }, 401); } catch { return json({ error: 'github' }, 503); }
}
function dates(url) {
  const from = url.searchParams.get('from') || '', to = url.searchParams.get('to') || '', iso = /^\d{4}-\d\d-\d\d$/;
  return iso.test(from) && iso.test(to) ? [from, to] : null;
}

async function stats(req, env, url) {
  const no = await refuse(req), range = dates(url);
  if (no) return no;
  if (!range) return json({ error: 'dates' }, 400);
  const sums = "COUNT(DISTINCT CASE WHEN kind='view' THEN uid END) people, COUNT(DISTINCT CASE WHEN kind='view' THEN sid END) visits, COALESCE(SUM(kind='wa'),0) wa, COALESCE(SUM(kind='tg'),0) tg, COALESCE(SUM(kind='rev'),0) rev";
  const both = "COUNT(DISTINCT CASE WHEN kind='view' THEN uid END) people, COUNT(DISTINCT CASE WHEN kind IN ('wa','tg') THEN uid END) wrote";
  const q = sql => env.DB.prepare(sql).bind(...range);
  const where = 'FROM hits WHERE day BETWEEN ? AND ?';
  const [total, days, sources, pages, clicks, countries, devices, first] = await env.DB.batch([
    q(`SELECT ${sums} ${where}`),
    q(`SELECT day, ${sums} ${where} GROUP BY day ORDER BY day`),
    q(`SELECT src name, ${both} ${where} GROUP BY src ORDER BY people DESC, wrote DESC LIMIT 20`),
    q(`SELECT path name, ${both} ${where} GROUP BY path ORDER BY people DESC, wrote DESC LIMIT 30`),
    q(`SELECT kind, label, target, COUNT(*) n, COUNT(DISTINCT uid) people ${where} AND kind<>'view' GROUP BY kind, label, target ORDER BY n DESC LIMIT 30`),
    q(`SELECT country name, ${both} ${where} GROUP BY country ORDER BY people DESC LIMIT 20`),
    q(`SELECT device name, ${both} ${where} GROUP BY device ORDER BY people DESC LIMIT 20`),
    env.DB.prepare("SELECT MIN(day) day, (SELECT MIN(day) FROM hits WHERE device<>'') detail FROM hits")
  ]);
  return json({ total: total.results[0], days: days.results, sources: sources.results, pages: pages.results,
    clicks: clicks.results, countries: countries.results, devices: devices.results, since: first.results[0].day, detail: first.results[0].detail });
}

// Single visits, newest first, each with all its steps. ?uid= gives every visit of one browser, whatever the dates.
const PAGE = 40;
async function visits(req, env, url) {
  const no = await refuse(req), range = dates(url), uid = url.searchParams.get('uid') || '';
  if (no) return no;
  if (!range) return json({ error: 'dates' }, 400);
  const skip = Math.max(0, parseInt(url.searchParams.get('skip'), 10) || 0), only = url.searchParams.get('only') === 'wrote';
  const list = (await env.DB.prepare(`SELECT sid, MIN(uid) uid, MIN(ts) t FROM hits WHERE ${uid ? 'uid = ?' : 'day BETWEEN ? AND ?'} GROUP BY sid ${only ? "HAVING MAX(kind IN ('wa','tg')) = 1" : ''} ORDER BY t DESC LIMIT ? OFFSET ?`)
    .bind(...(uid ? [uid] : range), PAGE + 1, skip).all()).results;
  const more = list.length > PAGE, page = list.slice(0, PAGE);
  const [steps, past] = await env.DB.batch([
    env.DB.prepare('SELECT sid, ts, kind, path, src, target, label, place, tag, country, device FROM hits WHERE sid IN (SELECT value FROM json_each(?)) ORDER BY ts, id LIMIT 4000').bind(JSON.stringify(page.map(v => v.sid))),
    env.DB.prepare('SELECT uid, sid, MIN(ts) t FROM hits WHERE uid IN (SELECT value FROM json_each(?)) GROUP BY uid, sid ORDER BY t').bind(JSON.stringify([...new Set(page.map(v => v.uid))]))
  ]);
  const bySid = {}, order = {};
  for (const { sid, ...s } of steps.results) (bySid[sid] = bySid[sid] || []).push(s);
  for (const p of past.results) (order[p.uid] = order[p.uid] || []).push(p.sid);
  return json({ more, visits: page.map(v => ({ uid: v.uid, n: order[v.uid].indexOf(v.sid) + 1, of: order[v.uid].length, steps: bySid[v.sid] || [] })) });
}
