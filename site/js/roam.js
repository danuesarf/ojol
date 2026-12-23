// Riding wherever he steers: the kerbs, medians and walls that stop a wheel, the road that lies under it, and the way ahead laid out again whenever he goes his own way.
import { clamp, lerp } from './gfx.js';
import { Route, wrap, cw, spanOf } from './net.js';

const CELL = 16, TIP = [0, .06, .22, .5, .9, 1.4, 2.2], _o = {}, _n = {}, _m = {};
const WHEELS = [[.74, .24], [-.60, .24], [.08, .33]]; // metres ahead of his seat, and how wide: front wheel, back wheel, engine
export const twin = l => l === l.edge.fwd ? l.edge.rev : l.edge.fwd; // the same road the other way, also where nobody is meant to ride that way
// how far to the right of a line the last asphalt is, the other carriageway included
export const across = e => e.two ? e.hw : 2 * e.off + e.hw;

// where a point lies along a line and how far off it, starting from a good guess
export function foot(l, x, z, s, o, lo = -40, hi = 1e9) { let d = 0; for (let i = 0; i < 5; i++) { s = clamp(s, lo, hi); l.at(s, o); const sn = Math.sin(o.th), cs = Math.cos(o.th), dx = x - o.x, dz = z - o.z, f = dx * sn - dz * cs; d = dx * cs + dz * sn; if (Math.abs(f) < .004) break; s += clamp(f / clamp(1 - o.k * d, .4, 2.5), -30, 30); } o.s = clamp(s, lo, hi); o.d = d; return o; }

export class Roam {
  constructor(city) { this.c = city; this.cells = new Map(); this.segs = []; this.tick = 0; this.build(); }

  // ---- what stops a wheel. p: points along the foot of a kerb or wall. lv: 0 on the streets, 1 down in the tunnel, 2 both
  wall(p, tag, lv = 0) {
    for (let i = 1; i < p.length; i++) {
      const [x0, z0] = p[i - 1], [x1, z1] = p[i], l = Math.hypot(x1 - x0, z1 - z0); if (l < .02) continue; const s = { x0, z0, ux: (x1 - x0) / l, uz: (z1 - z0) / l, l, tag, lv, t: 0 }; this.segs.push(s);
      for (let a = Math.floor((Math.min(x0, x1) - 1) / CELL), A = Math.floor((Math.max(x0, x1) + 1) / CELL); a <= A; a++) for (let b = Math.floor((Math.min(z0, z1) - 1) / CELL), B = Math.floor((Math.max(z0, z1) + 1) / CELL); b <= B; b++) { const k = a * 4096 + b; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(s); }
    }
  }
  at(x, z) { return this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)); }
  build() {
    const c = this.c, tn = c.tun, pt = (l, s, d) => { l.at(s, _o); return [_o.x + Math.cos(_o.th) * d, _o.z + Math.sin(_o.th) * d]; }, along = (l, a, b, d) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / 3)); return Array.from({ length: n + 1 }, (_, i) => pt(l, lerp(a, b, i / n), d)); };
    const less = (a, b, holes) => holes.reduce((r, [u, v]) => r.flatMap(([p, q]) => v <= p || u >= q ? [[p, q]] : [[p, u], [v, q]].filter(k => k[1] - k[0] > .05)), [[a, b]]);
    for (const id in c.E) {
      const e = c.E[id], l = e.fwd, a = l.a, b = l.b, out = across(e); if (e.tun) continue;
      for (const sd of [-1, 1]) { const holes = (e.cuts || []).filter(g => g.side === sd).map(g => [g.f0, g.f1]); if (sd > 0 && e.split) holes.push(e.split); for (const [u, v] of less(a - 1, b + 1, holes)) this.wall(along(l, u, v, sd < 0 ? -e.hw : out), 'kerb'); }
      // the median: islands between the openings, with rounded ends
      if (e.two) continue; const rc = Math.min(e.med, 2.2), inset = t => rc - Math.sqrt(Math.max(0, rc * rc - (rc - t) ** 2)), T = TIP.map(t => t / 2.2 * rc), R = e.hw + 2 * e.med, end = (s, k) => [...[...T].reverse().map(t => pt(l, s + k * t, e.hw + inset(t))), ...T.map(t => pt(l, s + k * t, R - inset(t)))];
      for (const [u, v] of less(a, b, e.gaps.map(g => [g.f - g.hl, g.f + g.hl]))) {
        const ramp = tn && e.gaps.some(g => g.mrg && Math.abs(g.f - g.hl - v) < .5); if (!ramp) { this.wall([...end(u, 1), ...along(l, u + rc, v - rc, R), ...end(v, -1).reverse(), ...along(l, u + rc, v - rc, e.hw).reverse()], 'median'); continue; }
        // here the road from the tunnel comes up between the carriageways
        const w = tn.l.edge.hw + .05; this.wall([...along(l, u + rc, v, e.hw).reverse(), ...end(u, 1), ...along(l, u + rc, v, R)], 'median'); this.wall([pt(l, v, e.hw), pt(tn.l, tn.w1, -w)], 'median', 2); this.wall([pt(l, v, R), pt(tn.l, tn.w1, w)], 'median', 2);
      }
    }
    for (const k of c.kerbs) this.wall(k.p, 'corner'); for (const id in c.N) { const G = c.N[id].ring; if (G) this.wall(Array.from({ length: 73 }, (_, i) => [G.x + Math.sin(i / 72 * Math.PI * 2) * G.ri, G.z - Math.cos(i / 72 * Math.PI * 2) * G.ri]), 'median'); } for (const s of c.stops) this.wall(s.kerb, 'end');
    if (tn) { const w = tn.l.edge.hw + .05, E = c.E.edu, l = tn.l; this.wall(along(l, tn.sN, tn.w1, -w), 'wall', 1); this.wall(along(l, l.a, tn.w1, w), 'wall', 1); if (E.split) { this.wall([pt(E.fwd, E.split[0], E.hw), pt(l, l.a, w), pt(l, l.a + 2, w)], 'kerb', 2); this.wall([pt(E.fwd, E.split[1], E.hw), pt(l, tn.sN, -w)], 'median', 2); } }
  }
  dump() { return this.segs.map(s => [s.x0, s.z0, s.x0 + s.ux * s.l, s.z0 + s.uz * s.l, s.lv ? 'lv' + s.lv : s.tag].map(v => typeof v === 'number' ? +v.toFixed(2) : v)); }

  // Pushes the bike clear of everything solid and turns it along whatever it slides against. Returns how hard it met it, in m/s straight into it
  bump(R, dt) {
    let hit = 0, sq = 0; R.solid = 0; const down = R.tun ? 1 : 0;
    for (let n = 0; n < 2; n++) for (const [q, r] of WHEELS) {
      let sn = Math.sin(R.hd), cs = Math.cos(R.hd), px = R.x + sn * q, pz = R.z - cs * q; const near = this.at(px, pz); if (!near) continue;
      for (const s of near) {
        if (s.lv !== 2 && s.lv !== down) continue; const t = clamp((px - s.x0) * s.ux + (pz - s.z0) * s.uz, 0, s.l), nx = px - s.x0 - s.ux * t, nz = pz - s.z0 - s.uz * t, dd = nx * nx + nz * nz; if (dd >= r * r) continue;
        const D = Math.sqrt(dd) || 1e-4, ax = nx / D, az = nz / D, f = sn * ax - cs * az, side = cs * ax + sn * az, w = q * side, k = (r - D) / (1 + w * w / .35), into = -R.v * f; R.x += ax * k; R.z += az * k; R.hd += clamp(w * k / .35, -.05, .05); if (into > hit) { hit = into; R.wx = ax; R.wz = az; R.wtag = s.tag; } R.solid = Math.sign(side) || 1;
        if (into > 0) sq = Math.max(sq, f * f); sn = Math.sin(R.hd); cs = Math.cos(R.hd); px = R.x + sn * q; pz = R.z - cs * q;
      }
    }
    if (sq) R.v *= Math.exp(-dt * (30 * sq * sq + 1.2 * sq)); return hit; // next to nothing lost along it, everything lost straight into it
  }
  // metres to the first thing solid if he keeps turning as he does now, and how squarely he would meet it (0 along it, 1 head on)
  ahead(R, far, o) {
    let x = R.x, z = R.z, h = R.hd; const st = 1.1, k = clamp((R.yr || 0) / Math.max(R.v, 3), -.35, .35), down = R.tun ? 1 : 0; for (let m = .9; m < far; m += st) {
      h += k * st * Math.exp(-m * .05); const dx = Math.sin(h), dz = -Math.cos(h); for (const s of this.at(x + dx * st, z + dz * st) || []) { if (s.lv !== 2 && s.lv !== down) continue; const ex = s.ux * s.l, ez = s.uz * s.l, q = dx * st * ez - dz * st * ex; if (Math.abs(q) < 1e-6) continue; const a = ((s.x0 - x) * ez - (s.z0 - z) * ex) / q, b = ((s.x0 - x) * dz - (s.z0 - z) * dx) * st / q; if (a >= 0 && a <= 1 && b >= 0 && b <= 1) { o.sq = Math.abs(dx * s.uz - dz * s.ux); return m + a * st; } } x += dx * st; z += dz * st;
    } o.sq = 0; return far;
  }

  // ---- places where roads meet: a junction, the mouth of a side street, or the round end of a road. arms: every road that leaves it
  zone(e, end) {
    const key = 'z' + end; if (e[key] !== undefined) return e[key]; const c = this.c, id = end === 'a' ? e.a : e.b, open = end === 'a' ? e.sa : e.sb, out = (E, dir) => dir > 0 ? E.fwd : E.rev; let z = null;
    if (id) { const n = c.N[id]; z = n.zone ??= { k: 'node', ring: n.ring, x: n.x, z: n.z, arms: n.ends.map(q => ({ l: out(q.e, q.dir), bad: !q.line })) }; }
    else if (open) { const p = e.mid.at(end === 'a' ? 0 : e.mid.len, {}), g = c.mouths.filter(g => g.street === e).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (g) z = g.zone ??= { k: 'mouth', g, x: g.x, z: g.z, arms: [{ l: out(e, end === 'a' ? 1 : -1), bad: e.one && end === 'b' }] }; }
    else { const p = e.mid.at(end === 'a' ? 0 : e.mid.len, {}); z = { k: 'end', x: p.x, z: p.z, arms: [{ l: out(e, end === 'a' ? 1 : -1) }] }; }
    return e[key] = z;
  }
  // the zone a line runs into (1) or comes out of (0)
  edge(l, on) { return this.zone(l.edge, (l.dir > 0) === !!on ? 'b' : 'a'); }
  mouthAt(l, s) { const g = l.cuts?.find(g => s > g.s0 - 3 && s < g.s1 + 3); return g ? this.zone(g.street, g.street.fwd === this.outOf(g) ? 'a' : 'b') : null; }
  outOf(g) { const e = g.street, a = e.mid.at(0, _m), da = Math.hypot(a.x - g.x, a.z - g.z), b = e.mid.at(e.mid.len, _m); return da < Math.hypot(b.x - g.x, b.z - g.z) ? e.fwd : e.rev; }

  // which road he is on now, and where. Uses nothing but where he is and which way he faces
  find(R) {
    const A = R.on, q = _n, T = this.c.tun;
    for (let n = 0; n < 4; n++) {
      if (A.l) {
        const l = A.l, e = l.edge, H = e.hw, far = across(e); foot(l, R.x, R.z, A.s, q); const psi = wrap(R.hd - q.th);
        if (Math.abs(psi) > 1.95) { A.l = twin(l); A.s = foot(A.l, R.x, R.z, A.l.len - q.s, _m).s; continue; } // he has turned round
        A.s = q.s; A.d = q.d; A.psi = psi; A.th = q.th; A.y = q.y; A.g = q.g; let z = null, by = l;
        if (e.tun) { const s = l.dir > 0 ? q.s : foot(T.l, R.x, R.z, l.len - q.s, _m).s; if (s > T.w1 + .6) { this.move(A, this.c.E.cbdW.fwd, R); continue; } if (s < T.l.a - .8 || s < T.sN && Math.abs(q.d) > H + .5) { this.move(A, this.c.E.edu.fwd, R); continue; } return A; }
        if (T && (e.id === 'edu' || e.id === 'cbdW') && q.d > H - .2) { const t = foot(T.l, R.x, R.z, e.id === 'edu' ? 6 : T.w1, _m); if (Math.abs(t.d) < 4.6 && (e.id === 'edu' ? l.dir > 0 && t.s > T.l.a - .2 && t.s < T.sN + 12 : t.s < T.w1 && t.s > T.w1 - 9)) { this.move(A, T.l, R); continue; } }
        if (q.s > l.b + .4) z = this.edge(l, 1); else if (q.s < l.a - .4) z = this.edge(l, 0); else if (q.d < -H - .45) z = this.mouthAt(l, q.s); else if (q.d > far + .45) { const b = twin(l); z = this.mouthAt(b, foot(b, R.x, R.z, b.len - q.s, _m).s); if (z && e.two && !e.one) by = b; }
        if (!z) return A; A.z = z; A.from = q.s < l.a - .4 ? null : by; A.l = null; A.n = 0; continue;
      }
      const a = this.arm(A.z, R); if (!a) return A; A.l = a.l; A.s = a.s; A.z = null; A.from = null;
    }
    return A;
  }
  move(A, l, R) { const q = foot(l, R.x, R.z, l.near(R.x, R.z, _m).s, _m), b = Math.cos(R.hd - q.th) < 0; A.l = b ? twin(l) : l; A.s = b ? l.len - q.s : q.s; A.z = null; }
  // out of the open space and onto one of its roads?
  arm(z, R) {
    let best = null; const put = (l, s, d, th) => { const c = Math.cos(R.hd - th), k = Math.abs(c) - Math.abs(d) * .004; if (!best || k > best.k) best = c >= 0 ? { l, s, k } : { l: twin(l), s: twin(l).len - s, k }; };
    for (const a of z.arms) { const l = a.l, q = foot(l, R.x, R.z, l.a + 3, _m); if (q.s > l.a + .1 && q.s < l.b - 1 && q.d > -l.edge.hw - .4 && q.d < across(l.edge) + .4) put(l, q.s, q.d, q.th); }
    if (z.g) { const l = z.g.line, q = foot(l, R.x, R.z, (z.g.s0 + z.g.s1) / 2, _m); if (q.d > -l.edge.hw + .1 && q.d < l.edge.hw + 1) put(l, q.s, q.d, q.th); } return best;
  }

  // ---- the way ahead. Follows him; his own choice always wins over what the guide had in mind
  follow(R) {
    const c = this.c, A = this.find(R), P = c.path, S = P.seg; let i = Math.max(0, S.indexOf(R.seg));
    if (A.l) {
      let g = null; for (let k = Math.max(0, i - 2); k < S.length && k < i + 5; k++) { const q = S[k]; if (!q.edge || q.line !== A.l) continue; const e1 = q.e0 + q.s1 - q.s0, n = S[k + 1], turn = n && !n.edge && e1 < q.line.b - 2, lag = turn ? (Math.abs(A.psi) > .14 || (n.u ? A.d > A.l.edge.hw - 2.2 : A.d < -A.l.edge.hw + 1.6)) ? n.u ? 34 : 24 : 4 : 6; if (A.s > q.e0 - (k && !S[k - 1].edge ? 40 : 6) && A.s < e1 + lag) { g = q; break; } }
      if (!g) { this.lay(R); g = c.path.seg[0]; R.off_ = (R.off_ || 0) + 1; }
      R.seg = g; R.line = A.l; R.ls = A.s; R.d = A.d; R.psi = A.psi; R.rh = A.th; R.s = g.s0 + clamp(A.s - g.e0, .02, g.s1 - g.s0 - .02);
      const e = A.l.edge; R.y = e.tun ? A.y : 0; R.tun = !!e.tun; R.wrong = Math.cos(A.psi) > .5 && (e.one ? A.l.dir < 0 : e.two ? A.d > .6 : A.d > e.hw + 2 * e.med - .2); return;
    }
    // in the open: keep to the arc that leads where he is heading
    let g = null; const ok = k => S[k] && !S[k].edge && S[k + 1]?.edge && (S[k - 1]?.line === A.from || !A.from); for (let k = Math.max(0, i - 1); k < i + 4; k++) if (ok(k) && A.z.arms.some(a => a.l === S[k + 1].line) || ok(k) && A.z.g && S[k + 1].line.edge === A.z.g.e) { g = S[k]; break; }
    const to = this.aim(R, A.z, g && S[S.indexOf(g) + 1].line, A); const lap = g && A.z.ring && this.missed(R, A.z.ring, g); if (!g || lap || S[S.indexOf(g) + 1].line !== to) { if (g && !lap && !A.z.ring) R.off_ = (R.off_ || 0) + 1; this.via(A.from, to, A.z, R); const Q = c.path.seg; g = Q.find(q => !q.edge) || Q[0]; if (A.z.ring && g.line?.ring) { const q = g.line.ring; let k = cw(Math.atan2(R.x - q.G.x, -(R.z - q.G.z)) - q.f); if (k > 5.2) k -= Math.PI * 2; R.s = g.s0 + clamp(q.s0 + k * q.r, 0, g.line.len); } }
    const q = foot(c.path, R.x, R.z, clamp(R.s, g.s0, g.s1), _n, g.s0 + .02, g.s1 - .02); R.seg = g; R.line = null; R.ls = 0; R.s = q.s; R.d = q.d; R.psi = wrap(R.hd - q.th); R.rh = q.th; R.y = 0; R.tun = false; R.wrong = false;
  }
  // round the island: has he gone past the way out his path had in mind?
  missed(R, G, g) { const q = g.line?.ring; if (!q || Math.hypot(R.x - G.x, R.z - G.z) > G.ro + 1.5 || R.s < g.s0 + q.s1 - 6) return false; const end = q.f + (q.s1 - q.s0) / q.r + .38, a = cw(Math.atan2(R.x - G.x, -(R.z - G.z)) - end); return a > .16 && a < 2; }
  // the next road he comes to on his way round, unless he is being led to one of them
  round(R, z, keep) { const G = z.ring, f = Math.atan2(R.x - G.x, -(R.z - G.z)); if (keep && this.c.guide) return keep; const to = l => { const p = l.at(l.a, _m); return cw(Math.atan2(p.x - G.x, -(p.z - G.z)) - f); }; if (keep && to(keep) < Math.PI * 2 - .3) return keep; return z.arms.filter(a => !a.bad).map(a => [cw(to(a.l) + .3), a.l]).sort((a, b) => a[0] - b[0])[0][1]; }
  // which of the roads round here he is pointing at. keep: the one it was so far, given up only when he clearly means another
  aim(R, z, keep, A) {
    if (z.ring) return this.round(R, z, keep);
    // a way that leads to a customer stands until he has clearly gone past it. A right turn starts late in a wide junction
    if (keep && this.c.guide) { const p = keep.at(keep === z.g?.line ? z.g.s1 + 4 : keep.a, _m), dx = p.x - R.x, dz = p.z - R.z, m = Math.hypot(dx, dz); if (A.from && keep === twin(A.from) ? m < 70 : m < 8 || Math.abs(wrap(Math.atan2(dx, -dz) - R.hd)) < 2.1) return keep; }
    if (z.k === 'end' || z.g && A.from === z.g.line) return z.arms[0].l; const h = R.hd + clamp((R.yr || 0) * .8, -.8, .8), of = (l, s, bad) => { const p = l.at(s, _m), b = wrap(Math.atan2(p.x - R.x, -(p.z - R.z)) - h), g = wrap(p.th - h); return Math.abs(b) + .5 * Math.abs(g) + (bad ? .5 : 0); }; let best = null, was = 9; for (const a of z.arms) { if (A.from && a.l === twin(A.from) && z.arms.length > 1 && Math.abs(wrap(h - A.from.th[A.from.th.length - 1])) < 1.9) continue; const k = of(a.l, a.l.a, a.bad); if (a.l === keep) was = k; if (!best || k < best.k) best = { l: a.l, k }; }
    if (z.g) { const l = z.g.line, k = of(l, z.g.s1 + 4); if (l === keep) was = k; if (!best || k < best.k) best = { l, k }; } return keep && was < 9 && best.k > was - (this.c.guide ? .9 : .3) ? keep : best.l;
  }
  // a new way ahead from where he is on a road
  lay(R) { const c = this.c, A = R.on, a = Math.max(A.l.a, A.s - 36); c.afresh(() => { c.lay(A.l, a, A.s + 5); c.grow(A.s - a + 1150); }); c.fillAt.x += 1e5; }
  // the guide changed its mind. In the middle of a turn that has to wait until he is through
  again(R) { if (!R.seg?.edge) { R.redo = 1; return; } R.redo = 0; if (!R.on.l) Object.assign(R.on, { l: R.line, s: R.ls, z: null, from: null }); const P = this.c.path; this.lay(R); if (P !== this.c.path) this.follow(R); }
  // and from one road to another across the open. from: null when he rolled back into it
  via(from, to, z, R) {
    const c = this.c; from ??= (z.arms.map(a => twin(a.l)).filter(l => l !== twin(to)).sort((a, b) => Math.abs(wrap(a.at(a.b, _m).th - to.at(to.a, _o).th)) - Math.abs(wrap(b.at(b.b, _m).th - to.at(to.a, _o).th)))[0]) || z.g?.line || twin(to); const e = from.edge; let laps = 0; if (z.ring && R) { const G = z.ring, a = from.at(from.b, {}), S = spanOf(G, a, to.at(to.a, _m)), k = cw(Math.atan2(R.x - G.x, -(R.z - G.z)) - Math.atan2(a.x - G.x, -(a.z - G.z))); if (k > S + .14 && k < 6.0) laps = 1; }
    c.afresh(P => { if (z.g && from === z.g.line) { const t = from.side.find(t => t.into === to), s = t ? t.at : (z.g.s0 + z.g.s1) / 2 - 8; P.push(from, Math.max(from.a, s - 30), s, e.L, e, from.dir); t ? c.swing(t) : c.extend({ line: to, at: to.a }); }
    else { P.push(from, Math.max(from.a, from.b - 30), from.b, e.L, e, from.dir); c.extend({ line: to, laps, at: to === z.g?.line ? from.join?.at ?? z.g.s1 + 4 : to.a }); } c.grow(1200); }); c.fillAt.x += 1e5;
  }
  // puts him on a road, facing along it
  put(R, l, s, d) { l.at(s, _o); R.x = _o.x + Math.cos(_o.th) * d; R.z = _o.z + Math.sin(_o.th) * d; R.hd = _o.th; R.yr = 0; Object.assign(R.on, { l, s, z: null, from: null }); }
}
