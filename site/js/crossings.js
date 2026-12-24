// Zebra crossings: at every junction, and halfway along the roads where the bus stops are. Traffic gives way to whoever is on them.
import { T, L_BACK } from './gfx.js';
import { Geo, M, pieces } from './geo.js';
import { zebra, band } from './net.js';
import { JPO } from './bundaran.js';

export class Crossing {
  // m: metres along the middle of the road
  constructor(city, e, m, node, id) { this.id = id; this.e = e; this.node = node; this.two = !!e.two; const o = e.mid.at(m, {}); this.x = o.x; this.z = o.z; this.th = o.th; this.cx = Math.cos(o.th); this.cz = Math.sin(o.th); this.half = e.half; this.off = e.off; this.hw = e.hw; this.med = e.med; this.peds = []; this.seen = -99; this.on = []; for (const l of [e.fwd, e.rev]) { const s = l.near(this.x, this.z).s, h = { cross: this, line: l, s, s0: s, s1: s }; l.haz.push(h); this.on.push(h); } }
  // u: metres across the road, 0 on the median, negative on the left of the traced direction
  at(u, w, o) { o.x = this.x + this.cx * u + this.cz * w; o.z = this.z + this.cz * u - this.cx * w; return o; }
  lane(line, d) { return line.dir > 0 ? d - this.off : this.off - d; }
  span(line) { return this.two ? [-this.half, this.half] : line.dir > 0 ? [-this.half, -this.med] : [this.med, this.half]; }
  busy(h, v) { if (!this.peds.length) return false; const vu = this.lane(h.line, v.d), W = v.wid / 2 + .6, [a, b] = this.span(h.line); for (const p of this.peds) { if (p.mode === 'ask' && this.mid && v.seed < .3 && Math.abs(p.u - (p.dir > 0 ? a : b)) < 3) return true; if (p.mode !== 'cross' || p.u < a - 1.2 || p.u > b + 1.2) continue; if ((vu - p.u) * p.dir > -W) return true; } return false; }
}

export function makeCrossings(city) {
  const L = [], o = {}, W = city.word, paint = new Geo(6), WH = M(0xcfcdc4, .7, 0, 'concrete'), YE = M(0xd9a31c, .7, 0, 'concrete'); let id = 1;
  for (const id_ in city.N) { const n = city.N[id_]; if (n.ends.length < 3 || n.free) continue; for (const q of n.ends) { const into = q.into, l = into || q.line; l.at(into ? l.b - 4 : l.a + 4, o); const m = q.e.mid.near(o.x + Math.cos(o.th) * q.e.off, o.z + Math.sin(o.th) * q.e.off).s; const c = new Crossing(city, q.e, m, n, id++); c.into = into; L.push(c); } }
  // halfway: beside a bus stop, never close to a junction, an opening or a side street
  const mids = []; for (const h of city.halte || []) { const l = h.line, e = l.edge; let best = null; if (JPO[e.id]) { l.at(h.s, o); const m = e.mid.near(o.x, o.z).s; if (JPO[e.id].some(q => Math.abs(q - m) < 130)) continue; } // there one climbs the footbridge
    for (const k of [18, -20, 28, -30, 40, -42]) { const s = h.s + k; if (s < l.a + 60 || s > l.b - 90) continue; l.at(s, o); const x = o.x + Math.cos(o.th) * e.off, z = o.z + Math.sin(o.th) * e.off, m = e.mid.near(x, z).s; if (e.gaps.some(g => Math.abs(g.s - m) < 34) || mids.some(q => Math.hypot(q[0] - x, q[1] - z) < 190)) continue; if ([-1, 1].some(d => [-4, 0, 4].some(j => { const f = e.fwd.near(x, z).s; return city.mouth(e.fwd, f + j, d, e.two ? 2 * e.hw : 2 * e.half); }))) continue; if (l.side.some(t => Math.abs(t.at - s) < 40) || city.lines.some(q => q.join?.line === l && Math.abs(q.join.at - s) < 40)) continue; if (city.cross.some(c => Math.hypot(c.x - x, c.z - z) < 60)) continue; best = [x, z, m, e]; break; } if (best) mids.push(best); }
  for (const [, , m, e] of mids) {
    const c = new Crossing(city, e, m, null, id++); c.mid = 1; L.push(c); for (const h of c.on) { const l = h.line, p = l.at(h.s, {}); if (e.one && l.dir < 0) continue; if (!(e.two && l.dir < 0)) zebra(paint, p, e.hw, e.two, 0, WH); const st = l.at(h.s - 2.8, {}); paint.at(st.x, 0, st.z, [0, -st.th, 0], g => band(g.use(WH), -e.hw + .5, e.two && !e.one ? -.5 : e.hw - .5, .32, e.hw));
      // thick yellow bars that shake a hurried rider awake
      for (const back of [34, 26]) for (let i = 0; i < 4; i++) { const r = l.at(h.s - back + i * .9, {}); paint.at(r.x, 0, r.z, [0, -r.th, 0], g => band(g.use(YE), -e.hw + .45, e.two && !e.one ? -.45 : e.hw - .45, .34, e.hw, .022)); } for (const back of [34, 26]) l.haz.push({ strip: 1, s: h.s - back, s0: h.s - back, s1: h.s - back + 3 });
      city.extraAdd?.(l, h.s - 48, .9, 'rambuBSD', 'back', { D: [W.orang, W['PELAN-PELAN'], -1, -1] }); city.extraAdd?.(l, h.s + 2.6, .9, 'rambuBSD', 'back', { D: [W.zebra, -1, -1, -1] }); } }
  if (paint.P.length) for (const [, q] of pieces(paint.build(), (x, z) => Math.floor(x / 240) + ',' + Math.floor(z / 240))) { const m = new T.Mesh(q, city.paint); m.layers.enable(L_BACK); m.matrixAutoUpdate = false; const b = q.boundingSphere; city.group.add(m); city.stills.push({ m, x: b.center.x, z: b.center.z, r: b.radius, cast: -1e9, back: 70, view: 330 }); } for (const l of city.lines) l.haz.sort((a, b) => a.s0 - b.s0); return L;
}
