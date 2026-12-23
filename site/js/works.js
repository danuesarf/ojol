// Somebody is always digging up a road: signs, cones, a flagman who can hold the traffic, a digger, and a surface that punishes hurry.
import { T, V3, L_BACK, clamp, lerp, smooth } from './gfx.js';
import { Geo, M } from './geo.js';

const F = (a, b) => a + Math.random() * (b - a), NO = [-1, -1, -1, -1], WHITE = [1, 1, 1, 0], KIT = ['kerucut', 'barikade', 'papanGalian', 'gundukan', 'ekskavator', 'rambuKerja'];
export class Works {
  constructor(gfx, city, people) { this.c = city; this.P = people; this.g = gfx; this.sites = []; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.p = V3(); this.one = V3(1, 1, 1); this.up = V3(0, 1, 0); this.o = {}; this.acc = 9; this.mat = city.paint; }
  // free stretches only: no opening, crossing, junction or doorstep of an order in the way
  spots(places) { const S = []; for (const l of this.c.lines) { if (l._look.dual < .5 || l.b - l.a < 420) continue; for (let s = l.a + 190; s < l.b - 170; s += 40) { if (l.turns.some(t => t.at > s - 130 && t.at < s + 95) || l.side.some(t => t.at > s - 90 && t.at < s + 80) || this.c.lines.some(q => q.join?.line === l && q.join.at > s - 60 && q.join.at < s + 90) || l.back.turns.some(t => t.to > s - 60 && t.to < s + 70)) continue; if (l.haz.some(h => (h.cross || h.strip) && h.s > s - 120 && h.s < s + 90)) continue; if (places.some(p => p.line === l && p.s > s - 75 && p.s < s + 75)) continue; if ((this.c.halte || []).some(h => h.line === l && Math.abs(h.s - s) < 50)) continue; if (Math.max(...[-30, 0, 30].map(k => Math.abs(l.at(s + k, this.o).k))) > .006) continue; S.push([l, s]); } } return S; }
  reset(R, game) {
    for (const w of this.sites) { w.line.haz.splice(w.line.haz.indexOf(w.haz), 1); this.c.group.remove(w.mesh); w.mesh.geometry.dispose(); } this.sites = []; if (game.mode === 'menu') return; const S = this.spots(game.orders?.P || []).filter(([l, s]) => { const o = l.at(s, this.o); return Math.hypot(o.x - R.x, o.z - R.z) > 260; }).sort(() => Math.random() - .5);
    for (const [l, s] of S) { if (this.sites.length >= 6) break; const o = l.at(s, {}); if (this.sites.some(w => Math.hypot(w.x - o.x, w.z - o.z) < 520)) continue; this.open(l, s); }
  }
  open(l, s0) {
    const L = l._look, hw = L.hw, three = hw > 5, two = three && Math.random() < .35, dB = three ? two ? 1.35 : -2.25 : -.42, len = F(26, 38), s1 = s0 + len, w = { line: l, s0, s1, dB, hw, sf: s0 - 17, flag: { stop: false }, it: [], met: false, t: 0, felt: 0 }, o = l.at(s0, {}); w.x = o.x; w.z = o.z; w.haz = { works: w, s: s0, s0, s1: s1 + 12, sf: w.sf, lanes: three ? two ? 3 : 1 : 1, v: 6.4, flag: w.flag }; l.haz.push(w.haz); l.haz.sort((a, b) => a.s0 - b.s0); this.sites.push(w);
    const W = this.c.word, put = (t, s, d, r = 0, D = NO, y = -.02, sc = 1) => { l.at(s, o); w.it.push({ t, x: o.x + Math.cos(o.th) * d, z: o.z + Math.sin(o.th) * d, y, r: -o.th + r, D, sc, s, d }); }, edge = s => this.edge(w, s);
    put('rambuKerja', s0 - 112, -hw - .9, 0, [W.galian, W['PELAN-PELAN'], -1, -1], .12); put('rambuKerja', s0 - 60, -hw - .9, 0, [W.v30, -1, -1, -1], .12); put('papanGalian', s0 - 34, -hw + .1, 0, [W.galian, W['MAAF ADA GALIAN'], -1, -1], .10);
    for (let k = 0; k <= 7; k++) put('kerucut', s0 - 26 + k * 26 / 7, edge(s0 - 26 + k * 26 / 7), F(0, 3)); for (let s = s0 + 3.4; s < s1; s += 3.6) put('kerucut', s, dB, F(0, 3)); for (let k = 0; k <= 4; k++) put('kerucut', s1 + k * 3, edge(s1 + k * 3), F(0, 3)); const wide = dB + hw - .7; for (let k = 0, n = Math.max(1, Math.floor(wide / 2.15)); k < n; k++) put('barikade', s0 + 1.4, -hw + .75 + (k + .5) * wide / n);
    put('gundukan', s0 + 6.5, -hw + 1.5, F(0, 6), NO, -.03, two ? 1.15 : .82); put('gundukan', s1 - 3.5, -hw + 1.4, F(0, 6), NO, -.03, .72); w.dig = w.it.length; put('ekskavator', s0 + len * .56, lerp(-hw, dB, .46), .1, NO, -.02, three && !two ? .86 : two ? 1 : .84);
    // the hole, the milled lane beside it and two steel plates
    const g = new Geo(7), Q = (a, b, d0, d1, y, m) => { const n = Math.max(1, Math.ceil((b - a) / 5)); for (let i = 0; i < n; i++) { const p = [a + (b - a) * i / n, a + (b - a) * (i + 1) / n].map(s => { const q = l.at(s, {}); return [d0, d1].map(d => [q.x + Math.cos(q.th) * d - w.x, y, q.z + Math.sin(q.th) * d - w.z]); }); g.quad([p[0][0], p[0][1], p[1][1], p[1][0]], m); } }; Q(s0 + 2, s1 - 1, -hw + .5, dB - .55, -.006, M(0x5a4632, .97, 0, 'concrete', { su: .5 })); Q(s0 + len * .30, s1 - 6, -hw + 1.0, dB - 1.0, -.001, M(0x2a2019, .98, 0, 'concrete', { su: .5 })); Q(s0 - 6, s1 + 10, dB + .1, hw - .35, -.012, M(0x55504a, .95, 0, 'concrete', { su: .7 })); for (const s of [s0 + 7, s0 + len * .72]) Q(s, s + 1.9, dB + .5, hw - .6, .002, M(0x57504a, .82, .12, 'zinc')); w.mesh = new T.Mesh(g.build(), this.mat); w.mesh.position.set(w.x, 0, w.z); w.mesh.layers.enable(L_BACK); this.c.group.add(w.mesh); return w;
  }
  // how far the closed part reaches into the road at distance s
  edge(w, s) { const a = -w.hw + .25; return s < w.s0 ? lerp(a, w.dB, clamp((s - w.s0 + 26) / 26, 0, 1)) : s > w.s1 ? lerp(w.dB, a, clamp((s - w.s1) / 12, 0, 1)) : w.dB; }
  crew(w) { const l = w.line, at = (s, d, k, g, face, q = {}) => { l.at(s, this.o); return this.P.make(k, { mode: 'work', x: this.o.x + Math.cos(this.o.th) * d, z: this.o.z + Math.sin(this.o.th) * d, y: -.02, th: this.o.th + face, g, ...q }); }, m = (w.dB - w.hw) / 2; w.men = [at(w.sf + 1.5, Math.max(-w.hw + .8, this.edge(w, w.sf + 2) - .75), 'bendera', 5, Math.PI), at(w.s0 + 9.5, -w.hw + 1.1, 'tukang', 8, 1.2), at(w.s1 - 6, m + .4, 'tukang', 8, -2), at(w.s0 + 4, w.dB - .9, 'tukang', Math.random() < .5 ? 0 : 9, 2.4)]; }
  dismiss(w) { for (const a of w.men || []) this.P.drop(a); w.men = null; w.met = false; w.flag.stop = false; w.t = 0; w.told = 0; }

  step(dt, R, game) {
    R.dodge = undefined; R.limit = undefined; let rough = 0; const l = R.line, s = R.ls;
    for (const w of this.sites) {
      const d = Math.hypot(w.x - R.x, w.z - R.z); if (d < 230 && !w.men) this.crew(w); else if (d > 270 && w.men) this.dismiss(w); if (!w.men) continue; const f = w.flag, man = w.men[0]; const mine = l === w.line, ahead = mine ? w.sf - s : 1e9;
      // the flagman makes up his mind while there is still room to stop
      if (mine && !w.met && ahead < 92 && ahead > 50) { w.met = true; if (Math.random() < .62) { f.stop = true; w.t = 0; w.hold = F(3, 5); w.calm = 0; } } if (!mine && !f.stop && Math.random() < dt * .025) { f.stop = true; w.t = 0; w.hold = 5; w.calm = 0; w.solo = 1; }
      if (f.stop) { w.t += dt; if (mine && ahead < 14 && R.v < .8) w.calm += dt; else if (!mine) w.calm += dt; if (w.calm > w.hold || w.t > 17) { f.stop = false; if (mine && w.calm > 1) game.ev.push({ type: 'say', t: 'Oke, jalan pelan-pelan.' }); } if (mine && !w.told && ahead < 74) { w.told = 1; game.ev.push({ type: 'say', t: 'Bendera merah, berhenti dulu!', cls: 'big', ms: 2600 }); } } man.g = f.stop ? 3 : 5;
      if (mine) { const b = this.edge(w, s); if (s > w.s0 - 95 && s < w.s1 + 10) { R.dodge = w.dB + (w.hw - w.dB) * .42; if (s > w.s0 - 40) R.limit = 6.6; }
        if (was(w.ps, s, w.sf) && f.stop && R.v > 1.5) game.ev.push({ type: 'flag' }, { type: 'say', t: 'Woi! Disuruh berhenti, malah nyelonong.', cls: 'bad' }); w.ps = s;
        if (!R.crash && s > w.s0 - 26 && s < w.s1 + 12 && R.d < b + .32) { if (s > w.s0 - 1.5 && s < w.s0 + 2.5 && R.d < w.dB - .3) { if (R.v > 8.5) { R.tumble(null, 1); game.ev.push({ type: 'crash', v: null, wall: 1, say: 'Nabrak barikade galian.' }); } else { R.v = 0; R.shove(-.05, 0); } } else { { const k = Math.min(.12, b + .30 - R.d); R.x += Math.cos(R.rh) * k; R.z += Math.sin(R.rh) * k; R.d += k; if (R.psi < .05) R.hd += Math.min(.06, .05 - R.psi); } R.v *= .985; if (!(w.felt > 0)) { w.felt = 1.2; R.shake = 1; R.wob = 1; game.ev.push({ type: 'scrape', k: .5 }, { type: 'say', t: 'Kena kerucut!' }); } } } w.felt -= dt;
        if (s > w.s0 - 6 && s < w.s1 + 10) { rough = Math.max(rough, smooth(4, 13, R.v)); if (R.v > 9.2 && !w.shook) { w.shook = 1; if (R.joltK > .3) game.ev.push({ type: 'rough' }, { type: 'say', t: 'Jalan rusak, di bawah 30 aja.' }); } } else if (s > w.s1 + 14) w.shook = 0; } else w.ps = null;
    }
    // yellow bars before the zebra crossings
    if (l) for (const h of l.haz) if (h.strip && s > h.s0 - .4 && s < h.s1 + .4) { rough = Math.max(rough, smooth(5, 14, R.v)); if (R.v > 12.5 && R.joltK > .3 && !(this.bar > game.t)) { this.bar = game.t + 6; game.ev.push({ type: 'rough' }); } } R.rough = rough * (.15 + .85 * R.joltK);
  }
  draw(R, dt, game) {
    if ((this.acc += dt) < .08) return; this.acc = 0; const S = this.c.sets_, A = WHITE, B = [1, 1, 1, .4], C = [1, 0, game.t % .9 < .45 ? 1 : 0, 0], fx = Math.sin(R.hd), fz = -Math.cos(R.hd); for (const k of KIT) { S[k].near.begin(); S[k].back.begin(); } for (const w of this.sites) { if (Math.hypot(w.x - R.x, w.z - R.z) > 330) continue; for (const [i, e] of w.it.entries()) { const f = (e.x - R.x) * fx + (e.z - R.z) * fz, r = e.r + (i === w.dig ? .28 * Math.sin(game.t * .5 + w.s0) : 0); this.m.compose(this.p.set(e.x, e.y, e.z), this.q.setFromAxisAngle(this.up, r), this.one.setScalar(e.sc)); if (f > -6) S[e.t].near.push(this.m.elements, A, B, C, e.D); if (f < 4 && f > -80) S[e.t].back.push(this.m.elements, A, B, C, e.D); } } for (const k of KIT) { S[k].near.mark(); S[k].near.end(); S[k].back.end(); }
  }
}
const was = (a, b, x) => a !== null && a !== undefined && a < x && b >= x;
