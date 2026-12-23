// The way in. Everything that is a file is served by Cloudflare without this script; only the two addresses below end up here.
import { Kota } from './kota.js';
import { Papan } from './papan.js';
export { Kota, Papan };

const ROOMS = 8; // towns at most, 64 riders each. They fill one after the other, so friends nearly always meet

const sameSite = (q, u) => { try { return new URL(q.headers.get('Origin')).host === u.host; } catch { return false; } };

export default {
  async fetch(q, env, ctx) {
    const u = new URL(q.url);
    if (u.pathname === '/ws') {
      if (q.headers.get('Upgrade') !== 'websocket') return new Response('Butuh WebSocket', { status: 426 });
      if (!sameSite(q, u)) return new Response('Cuma dari gamenya', { status: 403 });
      if (u.searchParams.has('tes')) return env.KOTA.getByName('tes', { locationHint: 'apac' }).fetch(q); // kota.html trying the line, out of everybody's sight
      for (let i = 1; i <= ROOMS; i++) { const r = await env.KOTA.getByName(`bsd-${i}`, { locationHint: 'apac' }).fetch(q); if (r.status !== 503) return r; }
      return new Response('Semua kota penuh', { status: 503 });
    }
    if (u.pathname === '/papan' && q.method === 'GET') {
      const key = new Request(`${u.origin}/papan`), old = await caches.default.match(key); if (old) return old;
      const r = Response.json(await env.PAPAN.getByName('bsd', { locationHint: 'apac' }).daftar(), { headers: { 'Cache-Control': 'public, max-age=15' } });
      ctx.waitUntil(caches.default.put(key, r.clone())); return r;
    }
    return new Response('Nggak ada di sini', { status: 404, headers: { 'Cache-Control': 'no-store' } }); // never remembered: while a new version is going up, a file may be missing for a moment
  },
};
