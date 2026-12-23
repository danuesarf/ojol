// Riding wherever he steers: the kerbs, medians and walls that stop a wheel, and the road that lies under it.
import { clamp, lerp } from './gfx.js';
import { wrap } from './net.js';

const CELL = 16, TIP = [0, .06, .22, .5, .9, 1.4, 2.2], _o = {}, _n = {};

export class Roam {
  constructor(city) { this.c = city; this.cells = new Map(); this.segs = []; this.tick = 0; this.build(); }

  // ---- what stops a wheel. p: points along the foot of a kerb or wall
  wall(p, tag) {
    for (let i = 1; i < p.length; i++) {
      const [x0, z0] = p[i - 1], [x1, z1] = p[i], l = Math.hypot(x1 - x0, z1 - z0); if (l < .02) continue; const s = { x0, z0, x1, z1, ux: (x1 - x0) / l, uz: (z1 - z0) / l, l, tag, t: 0 }; this.segs.push(s);
      for (let a = Math.floor((Math.min(x0, x1) - 1) / CELL), A = Math.floor((Math.max(x0, x1) + 1) / CELL); a <= A; a++) for (let b = Math.floor((Math.min(z0, z1) - 1) / CELL), B = Math.floor((Math.max(z0, z1) + 1) / CELL); b <= B; b++) { const k = a * 4096 + b; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(s); }
    }
  }
  build() {
    const c = this.c, pt = (l, s, d) => { l.at(s, _o); return [_o.x + Math.cos(_o.th) * d, _o.z + Math.sin(_o.th) * d]; }, along = (l, a, b, d) => { const n = Math.max(1, Math.ceil((b - a) / 3)); return Array.from({ length: n + 1 }, (_, i) => pt(l, lerp(a, b, i / n), d)); };
    const less = (a, b, holes) => holes.reduce((r, [u, v]) => r.flatMap(([p, q]) => v <= p || u >= q ? [[p, q]] : [[p, u], [v, q]].filter(k => k[1] - k[0] > .05)), [[a, b]]);
    for (const id in c.E) {
      const e = c.E[id], l = e.fwd, a = l.a, b = l.b, out = e.two ? e.hw : 2 * e.half - e.hw; if (e.tun) continue;
      for (const sd of [-1, 1]) { const holes = (e.cuts || []).filter(g => g.side === sd).map(g => [g.f0, g.f1]); if (sd > 0 && e.split) holes.push(e.split); for (const [u, v] of less(a - 1, b + 1, holes)) this.wall(along(l, u, v, sd < 0 ? -e.hw : out), 'kerb'); }
      // the median: islands between the openings, with rounded ends
      if (!e.two) { const rc = Math.min(e.med, 2.2), m = e.hw + e.med, inset = t => rc - Math.sqrt(Math.max(0, rc * rc - (rc - t) ** 2)); for (const [u, v] of less(a, b, e.gaps.map(g => [g.f - g.hl, g.f + g.hl]))) { const T = TIP.map(t => t / 2.2 * rc), end = (s, k) => [...T.map(t => pt(l, s + k * t, e.hw + inset(t))).reverse(), ...T.map(t => pt(l, s + k * t, e.hw + 2 * e.med - inset(t)))]; const A = end(u, 1), B = end(v, -1).reverse(); void m; this.wall([...A, ...along(l, u + rc, v - rc, e.hw + 2 * e.med), ...B, ...along(l, u + rc, v - rc, e.hw).reverse()], 'median'); } }
    }
    for (const k of c.kerbs) this.wall(k.p, 'corner'); for (const s of c.stops) this.wall(s.kerb, 'end');
  }
  dump() { return this.segs.map(s => [s.x0, s.z0, s.x1, s.z1, s.tag].map(v => typeof v === 'number' ? +v.toFixed(2) : v)); }
}
void clamp; void wrap; void _n;
