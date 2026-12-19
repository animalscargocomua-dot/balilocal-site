// Перенос данных из локальной SQLite в Cloudflare через админку (после входа)
const D = require('/home/claude/balilocal/node_modules/better-sqlite3');
const fs = require('fs'), path = require('path');
const BASE = process.argv[2], USER = process.argv[3], PASS = process.env.PW;
const SRC = '/home/claude/test/data';
const db = new D(path.join(SRC, 'balilocal.db'), { readonly: true });
let cookie = '', csrf = '';
async function login() {
  const r = await fetch(BASE + '/admin/login', { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ user: USER, password: PASS, next: '/admin/villas' }) });
  cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  if (!cookie) throw new Error('login failed ' + r.status);
  const h = await (await fetch(BASE + '/admin/villas', { headers: { cookie } })).text();
  csrf = (h.match(/name="_csrf" value="([^"]+)"/) || [])[1];
}
async function post(body) {
  const r = await fetch(BASE + '/admin/api/import', { method: 'POST', headers: { cookie, 'x-csrf-token': csrf, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ error: r.status }));
  if (!r.ok) throw new Error(JSON.stringify(j));
  return j;
}
(async () => {
  await login();
  for (const t of ['villas', 'photos', 'articles', 'faq']) {
    const rows = db.prepare(`SELECT * FROM ${t}`).all();
    for (const row of rows) await post({ kind: 'rows', table: t, rows: [row] });
    console.log(t, rows.length);
  }
  const st = db.prepare(`SELECT * FROM settings WHERE key NOT IN ('site_url')`).all();
  await post({ kind: 'rows', table: 'settings', rows: st });
  console.log('settings', st.length);
  const files = fs.readdirSync(path.join(SRC, 'uploads')).filter((f) => /^[a-f0-9]{20}-(480|960|1600)\.webp$/.test(f));
  let n = 0;
  for (const f of files) { await post({ kind: 'media', key: f, data: fs.readFileSync(path.join(SRC, 'uploads', f)).toString('base64') }); n++; }
  console.log('media', n);
})().catch((e) => { console.error(e); process.exit(1); });
