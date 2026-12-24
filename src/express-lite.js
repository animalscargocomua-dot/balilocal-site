'use strict';
// Небольшая замена Express для Cloudflare: тот же API маршрутов (get/post/use/param),
// чтобы код сайта остался прежним.

// Повторяющееся поле (несколько галочек с одним именем) превращается в массив
function addField(o, k, v) {
  if (!(k in o)) o[k] = v;
  else if (Array.isArray(o[k])) o[k].push(v);
  else o[k] = [o[k], v];
}

function compile(pattern) {
  const keys = [];
  const src = pattern.replace(/\/$/, '').replace(/[.*+?^${}()|[\]\\]/g, (c) => (c === ':' ? c : '\\' + c))
    .replace(/:([A-Za-z_]\w*)/g, (_, k) => { keys.push(k); return '([^/]+)'; });
  return { re: new RegExp('^' + src + '/?$'), keys };
}

class Res {
  constructor() { this.statusCode = 200; this.headers = new Headers(); this.body = null; this.done = false; this.locals = {}; }
  status(c) { this.statusCode = c; return this; }
  setHeader(k, v) { if (k.toLowerCase() === 'set-cookie') this.headers.append(k, v); else this.headers.set(k, v); return this; }
  type(t) {
    const map = { html: 'text/html; charset=utf-8', 'text/plain': 'text/plain; charset=utf-8', 'application/xml': 'application/xml; charset=utf-8' };
    this.headers.set('Content-Type', map[t] || t); return this;
  }
  send(b) {
    if (!this.headers.has('Content-Type')) this.headers.set('Content-Type', 'text/html; charset=utf-8');
    this.body = b; this.done = true; return this;
  }
  json(o) { this.headers.set('Content-Type', 'application/json; charset=utf-8'); this.body = JSON.stringify(o); this.done = true; return this; }
  redirect(a, b) {
    const [code, url] = typeof a === 'number' ? [a, b] : [302, a];
    this.statusCode = code; this.headers.set('Location', url); this.body = null; this.done = true; return this;
  }
  toResponse() { return new Response(this.body, { status: this.statusCode, headers: this.headers }); }
}

function createApp() {
  const stack = []; // {method, path?, compiled?, prefix?, fns}
  const params = {};
  const app = {
    disable() {}, set() {},
    get(p, ...fns) { stack.push({ method: 'GET', compiled: compile(p), fns }); },
    post(p, ...fns) { stack.push({ method: 'POST', compiled: compile(p), fns }); },
    use(a, ...fns) {
      if (typeof a === 'function') stack.push({ use: true, prefix: '', fns: [a, ...fns] });
      else stack.push({ use: true, prefix: a, fns });
    },
    param(name, fn) { params[name] = fn; },
    async handle(request, extra = {}) {
      const url = new URL(request.url);
      const res = new Res();
      const query = {};
      for (const [k, v] of url.searchParams) if (!(k in query)) query[k] = v;
      const req = {
        method: request.method, path: decodeURIComponent(url.pathname), originalUrl: url.pathname + url.search, query, params: {}, body: {},
        headers: Object.fromEntries([...request.headers].map(([k, v]) => [k.toLowerCase(), v])),
        get(h) { return request.headers.get(h) || ''; },
        ip: request.headers.get('cf-connecting-ip') || '0.0.0.0', secure: url.protocol === 'https:',
        raw: request, form: null, ...extra,
      };
      // Тело запроса
      if (request.method === 'POST') {
        const ct = request.headers.get('content-type') || '';
        const len = Number(request.headers.get('content-length') || 0);
        if (ct.includes('application/x-www-form-urlencoded')) {
          if (len > 1024 * 1024) return new Response('Слишком большой запрос', { status: 413 });
          const sp = new URLSearchParams(await request.text());
          for (const [k, v] of sp) addField(req.body, k, v);
        } else if (ct.includes('application/json')) {
          if (len > (url.pathname === '/admin/api/import' ? 4 * 1024 * 1024 : 100 * 1024)) return new Response('Слишком большой запрос', { status: 413 });
          try { req.body = JSON.parse(await request.text()) || {}; } catch { req.body = {}; }
        } else if (ct.includes('multipart/form-data')) {
          if (len > 90 * 1024 * 1024) return new Response('Слишком большой запрос', { status: 413 });
          try { req.form = await request.formData(); } catch { req.form = new FormData(); }
          for (const [k, v] of req.form) if (typeof v === 'string') addField(req.body, k, v);
        }
      }
      const layers = [];
      for (const L of stack) {
        if (L.use) {
          if (!L.prefix || req.path === L.prefix || req.path.startsWith(L.prefix + '/')) layers.push({ L, p: {} });
        } else if (L.method === req.method || (L.method === 'GET' && req.method === 'HEAD')) {
          const m = L.compiled.re.exec(req.path);
          if (m) { const p = {}; L.compiled.keys.forEach((k, i) => { p[k] = m[i + 1]; }); layers.push({ L, p }); }
        }
      }
      // Последовательный запуск обработчиков с next()
      const fns = [];
      for (const { L, p } of layers) {
        fns.push({ p, fn: null, paramsCheck: true });
        for (const fn of L.fns) fns.push({ p, fn });
      }
      let i = 0;
      const run = async () => {
        while (i < fns.length && !res.done) {
          const item = fns[i++];
          if (item.paramsCheck) {
            req.params = item.p;
            for (const [k, v] of Object.entries(item.p)) {
              if (params[k]) {
                let ok = false;
                await params[k](req, res, () => { ok = true; }, v);
                if (!ok) return;
              }
            }
            continue;
          }
          let called = false;
          await item.fn(req, res, () => { called = true; });
          if (!called) return;
        }
      };
      try {
        await run();
      } catch (e) {
        console.error(e);
        return new Response('Ошибка сервера', { status: 500 });
      }
      if (!res.done) return new Response('Не найдено', { status: 404 });
      return res.toResponse();
    },
  };
  return app;
}

module.exports = { createApp };
