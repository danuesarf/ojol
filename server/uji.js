// Is the server itself all right? Two riders join an empty town of their own, one moves, and the other has to see it. Goes nowhere near the real towns, and shows
// on kota.html whether trouble lies here or with somebody's own network.
import { VERSI, pack } from '../site/js/wire.js';

const token = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const until = async f => { for (let i = 0; i < 160; i++) { if (f()) return; await scheduler.wait(25); } throw new Error('nggak ada jawaban'); };

export async function uji(env, origin) {
  const t0 = Date.now(), W = [], join = async n => {
    const r = await env.KOTA.getByName('tes', { locationHint: 'apac' }).fetch(new Request(`${origin}/ws?tes`, { headers: { Upgrade: 'websocket', Origin: origin } })), w = r.webSocket; if (!w) throw new Error(`status ${r.status}`);
    w.accept(); W.push(w); const c = { w, m: [], pos: 0 }; w.addEventListener('message', e => { typeof e.data === 'string' ? c.m.push(JSON.parse(e.data)) : c.pos++; }); w.send(JSON.stringify({ k: 'halo', v: VERSI, tok: token(), n, j: 'baru', b: 'bebek', c: 0, o: 0 })); await until(() => c.m.some(m => m.k === 'halo')); return c;
  };
  try { const a = await join('Tes satu'), b = await join('Tes dua'); a.w.send(pack({ t: Date.now() / 1000, x: 11900, z: 11900, th: 0, v: 0, w: 0, a: 0, lean: 0, f: 0 })); await until(() => b.pos); return { ok: true, ms: Date.now() - t0 }; }
  catch (e) { return { ok: false, kenapa: String(e?.message || e).slice(0, 120) }; } finally { for (const w of W) try { w.close(1000); } catch { } }
}
