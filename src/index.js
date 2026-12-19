import { DurableObject } from 'cloudflare:workers';
import dbmod from '../lib/db.js';
import app from '../server.js';

// Весь сайт и админка работают внутри одного Durable Object со встроенной SQLite.
export class Site extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    dbmod.init(ctx.storage);
  }
  async fetch(request) {
    return app.handle(request);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // www -> без www
    if (url.hostname.startsWith('www.')) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); }
    const isMedia = request.method === 'GET' && url.pathname.startsWith('/media/');
    const cache = caches.default;
    if (isMedia) { const hit = await cache.match(request); if (hit) return hit; }
    const stub = env.SITE.get(env.SITE.idFromName('main'));
    const res = await stub.fetch(request);
    if (isMedia && res.status === 200) ctx.waitUntil(cache.put(request, res.clone()));
    return res;
  }
};
