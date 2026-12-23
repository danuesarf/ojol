// One town: up to 64 riders who see each other. The town remembers who is there, passes on where they are, and says who was first with an order.
// It never sends what nobody can see, and while there is only one rider about it is asleep.
import { DurableObject } from 'cloudflare:workers';
import { FULL, OPEN, orderOf, slotStart } from '../site/js/clock.js';
import { BIKES, JOBS } from '../site/js/cards.js';
import { VERSI, SIZE, CAR, F, SAPA } from '../site/js/wire.js';
import { bersih } from './nama.js';

const NEAR = 700, SLOW = 3000, GATHER = 90, QUIET = 100000, PER_IP = 24, LONG = 400, CARS = 1 + SIZE + 200 * CAR, ASKED = 150000; // metres within which every move is passed on, ms between two looks at somebody further away, ms the moves of several riders are gathered, ms without a sign of life / bytes a rider and the cars around him may take, ms a request at a traffic light is remembered
const whole = (x, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(x)) || 0));
const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

export class Kota extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.P = new Map(); this.taken = new Map(); this.lampu = []; this.timer = 0;
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a?.tok) this.P.set(ws, this.fresh(a)); } // back from a nap
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  // what is known of a rider: i his number in this town, n name, j jacket, b bike, c instalments paid, o money made, tok who he is
  fresh(a) { return { ...a, s: null, x: null, z: null, seq: 0, seen: new Uint32Array(FULL), late: new Float64Array(FULL), at: Date.now(), left: 24, lt: Date.now() }; }
  keep(ws, p) { ws.serializeAttachment({ ip: p.ip, t: p.t, i: p.i, n: p.n, j: p.j, b: p.b, c: p.c, o: p.o, tok: p.tok }); }

  async fetch(q) {
    const S = this.ctx.getWebSockets(); if (S.length >= FULL && !this.sweep()) return new Response('Penuh', { status: 503 });
    const ip = (await hex(`${new Date().toISOString().slice(0, 10)} ${q.headers.get('CF-Connecting-IP') || ''}`)).slice(0, 8); // only good for counting, and only for today
    if (!this.env.UJI && S.filter(w => w.deserializeAttachment()?.ip === ip).length >= PER_IP) return new Response('Kebanyakan', { status: 429 });
    const [mine, his] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(his); his.serializeAttachment({ ip, t: Date.now() });
    return new Response(null, { status: 101, webSocket: mine });
  }

  // ---- what riders say
  async webSocketMessage(ws, m) {
    const p = this.P.get(ws), now = Date.now();
    if (p) { p.at = now; p.left = Math.min(24, p.left + (now - p.lt) * .014) - 1; p.lt = now; if (p.left < 0) { if (p.left < -80) this.drop(ws, 1008, 'kebanyakan'); return; } }
    if (typeof m !== 'string') { if (p && m.byteLength === SIZE) this.move(p, new Uint8Array(m)); else if (p && m.byteLength > SIZE && m.byteLength <= CARS) this.cars(p, new Uint8Array(m)); return; }
    if (m.length > LONG) return; let q; try { q = JSON.parse(m); } catch { return; } if (!q || typeof q !== 'object') return;
    if (q.k === 'halo') { if (!p) await this.hello(ws, q); return; } if (!p) return;
    if (q.k === 'jam') this.tell(ws, { k: 'jam', c: Number(q.c) || 0, t: now });
    else if (q.k === 'ambil') this.claim(ws, p, whole(q.o, 0, 2 ** 45), now);
    else if (q.k === 'klakson') this.around(p, 170, { k: 'klakson', i: p.i, q: q.q ? 1 : 0 });
    else if (q.k === 'teriak') this.around(p, 170, { k: 'teriak', i: p.i, q: whole(q.q, 0, SAPA.length - 1) });
    else if (q.k === 'lampu') this.light(p, whole(q.n, 0, 255), whole(q.a, 0, 7), now);
    else if (q.k === 'maju') await this.along(ws, p, q);
  }
  webSocketClose(ws, code) { this.drop(ws); try { ws.close(code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code) ? code : 1000); } catch { } }
  webSocketError(ws) { this.drop(ws); }

  async hello(ws, q) {
    if (q.v !== VERSI && this.ctx.id.name !== 'tes') { ws.close(4002, 'versi'); return; } if (typeof q.tok !== 'string' || !/^[0-9a-f]{32}$/.test(q.tok)) { ws.close(4000, 'siapa'); return; }
    const tok = (await hex(q.tok)).slice(0, 24); for (const [w, o] of [...this.P]) if (o.tok === tok) this.drop(w, 4001, 'pindah'); // the same rider again, on a new line
    if (this.P.has(ws)) return; const used = new Set([...this.P.values()].map(o => o.i)); let i = 0; while (used.has(i)) i++; if (i >= FULL) { ws.close(4003, 'penuh'); return; }
    const a = ws.deserializeAttachment() || {}, p = this.fresh({ ip: a.ip, t: Date.now(), i, tok, n: bersih(q.n, parseInt(tok.slice(0, 6), 16)), j: JOBS[q.j] ? q.j : 'baru', b: BIKES[q.b] ? q.b : 'bebek', c: whole(q.c, 0, 60), o: whole(q.o, 0, 1e10) });
    const now = Date.now(); for (const [id, e] of this.taken) if (now - e.t > OPEN * 1000 + 5000) this.taken.delete(id);
    this.tell(ws, { k: 'halo', i, n: p.n, t: now, kota: this.ctx.id.name || '', P: [...this.P.values()].map(o => [o.i, o.n, o.j, o.b, o.c, o.o]), T: [...this.taken].map(([id, e]) => [id, e.n]), L: this.lampu.filter(e => now - e[2] < ASKED) });
    this.P.set(ws, p); this.keep(ws, p); this.say({ k: 'masuk', p: [p.i, p.n, p.j, p.b, p.c, p.o] }, ws); this.soon(); this.ctx.waitUntil(this.count());
  }
  // which places are taken, for the board. Not worth waiting for
  count(more = 1) { if (this.ctx.id.name === 'tes') return Promise.resolve(); return this.env.PAPAN.getByName('bsd', { locationHint: 'apac' }).hitung(this.ctx.id.name || 'bsd', this.P.size, more).catch(() => { }); }

  // ---- where everybody is
  move(p, b) {
    if (b[0] !== 1) return; const x = (b[3] | b[4] << 8 | b[5] << 16) / 100 - 80000, z = (b[6] | b[7] << 8 | b[8] << 16) / 100 - 80000; if (Math.abs(x) > 12000 || Math.abs(z) > 12000) return;
    p.s = b; p.x = x; p.z = z; p.seq = p.seq % 4e9 + 1; if (this.P.size > 1) this.soon();
  }
  // the cars he drives, for whoever is near enough to see them. 3, where he is himself, the cars; what goes out is 4, his number, the time, the cars
  cars(p, m) {
    if (m[0] !== 3 || (m.length - 1 - SIZE) % CAR) return; this.move(p, m.slice(1, 1 + SIZE)); if (p.x === null || m.length === 1 + SIZE) return; const b = new Uint8Array(m.length - 1 - SIZE + 4); b[0] = 4; b[1] = p.i; b[2] = m[2]; b[3] = m[3]; b.set(m.subarray(1 + SIZE), 4);
    for (const [ws, q] of this.P) if (q !== p && q.s && !(q.s[17] & F.pergi) && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < NEAR * NEAR) this.send(ws, b);
  }
  // somebody comes up to a red light and asks for the green. Everybody is told, himself too, with the time it was asked: the lights follow from that
  light(p, n, a, now) { if (now - (p.la || 0) < 1500) return; p.la = now; const L = this.lampu; while (L.length && now - L[0][2] > ASKED) L.shift(); L.push([n, a, now]); this.say({ k: 'lampu', n, a, t: now }); }
  soon() { if (!this.timer) this.timer = setTimeout(() => { this.timer = 0; this.flush(); }, GATHER); }
  // everybody gets what is new to him: those close by at once, the others every three seconds
  flush() {
    const now = Date.now(), all = [...this.P.values()];
    for (const [ws, r] of this.P) {
      const L = []; for (const p of all) { if (p === r || !p.s || r.seen[p.i] === p.seq) continue; if (r.x !== null && (p.x - r.x) ** 2 + (p.z - r.z) ** 2 > NEAR * NEAR && now - r.late[p.i] < SLOW) continue; r.seen[p.i] = p.seq; r.late[p.i] = now; L.push(p); }
      if (!L.length) continue; const b = new Uint8Array(1 + L.length * SIZE); b[0] = 2; L.forEach((p, k) => { b.set(p.s, 1 + k * SIZE); b[1 + k * SIZE] = p.i; }); this.send(ws, b);
    }
  }

  // ---- first come, first served
  claim(ws, p, id, now) {
    const { p: spot, k } = orderOf(id), age = now / 1000 - slotStart(spot, k); if (age < -4 || age > OPEN + 4) return; const e = this.taken.get(id);
    if (e && e.i !== p.i) { this.tell(ws, { k: 'hasil', o: id, n: e.n }); return; } if (this.taken.size > 400) for (const [q, f] of this.taken) if (now - f.t > 40000) this.taken.delete(q);
    this.taken.set(id, { i: p.i, n: p.n, t: now }); this.tell(ws, { k: 'hasil', o: id }); if (!e) this.say({ k: 'diambil', o: id, n: p.n }, ws);
  }

  // ---- how his loan is getting on: what he rides, what he has paid, and how it ended
  async along(ws, p, q) {
    const now = Date.now(); if (now - (p.lm || 0) < 700) return; p.lm = now; const was = `${p.b}${p.j}${p.c}`; p.c = whole(q.c, 0, 60); p.o = whole(q.o, 0, 1e10); if (BIKES[q.b]) p.b = q.b; if (JOBS[q.j]) p.j = q.j; this.keep(ws, p); if (was !== `${p.b}${p.j}${p.c}`) this.say({ k: 'ganti', p: [p.i, p.n, p.j, p.b, p.c, p.o] }, ws);
    if (typeof q.r !== 'string' || !/^[0-9a-z]{1,12}$/.test(q.r)) return; const w = ['leasing', 'rs', 'serah'].includes(q.w) ? q.w : '', at = v => Number.isFinite(v) && Math.abs(v) < 12000 ? v : null, x = at(q.x) ?? p.x, z = at(q.z) ?? p.z;
    let r = null; try { r = await this.env.PAPAN.getByName('bsd', { locationHint: 'apac' }).catat({ r: q.r, tok: p.tok, n: p.n, b: p.b, c: p.c, o: p.o, w, x, z }); } catch { }
    if (r?.ok && (w || p.c === 12)) this.say({ k: 'kabar', n: p.n, c: p.c, b: p.b, w, x, z, i: p.i }, ws);
  }

  // ---- the line
  send(ws, d) { try { ws.send(d); } catch { } }
  tell(ws, o) { this.send(ws, JSON.stringify(o)); }
  say(o, not) { const s = JSON.stringify(o); for (const ws of this.P.keys()) if (ws !== not) this.send(ws, s); }
  around(p, r, o) { if (p.x === null) return; const s = JSON.stringify(o); for (const [ws, q] of this.P) if (q !== p && q.x !== null && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < r * r) this.send(ws, s); }
  drop(ws, code, why) { const p = this.P.get(ws); if (code) try { ws.close(code, why); } catch { } if (!p) return; this.P.delete(ws); for (const q of this.P.values()) { q.seen[p.i] = 0; q.late[p.i] = 0; } this.say({ k: 'pergi', i: p.i }); this.ctx.waitUntil(this.count(0)); }
  // phones that went into a tunnel and never came out. Gives back whether that made room
  sweep() { const now = Date.now(); let n = 0; for (const ws of this.ctx.getWebSockets()) { const p = this.P.get(ws), t = Math.max(p?.at || ws.deserializeAttachment()?.t || 0, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0)); if (now - t < QUIET) continue; if (p) this.drop(ws, 4004, 'hilang'); else try { ws.close(4004, 'hilang'); } catch { } n++; } return n; }
}
