// Finds the way: metres still to ride from anywhere in the net to one spot at the kerb, turning round at the real openings where that is shorter.
// The net never changes, so what can follow what is worked out once, and the answer for a spot that is asked for again is kept.
const TURN = 45, RIGHT = 40, LEFT = 12, AHEAD = 22; // what a manoeuvre is worth in metres
const SPOT = new Map(), spot = (l, a) => { const k = l.key + a; let u = SPOT.get(k); if (!u) SPOT.set(k, u = { at: a, to: l.len - a, line: l, g: { R: 1.6, s: a, hl: 3 }, spot: 1 }); return u; };
export class Guide {
  constructor(city) {
    this.c = city; this.goal = null; this.kept = new Map(); const land = new Map(); for (const l of city.lines) land.set(l, [l.a]); for (const l of city.lines) { for (const t of l.turns) land.get(l.back).push(t.to); for (const j of [l.join, l.join2]) if (j) land.get(j.line).push(j.at); }
    const spins = new Map(); /* on a long street without a median one turns round where one likes; every 260 m is close enough for the reckoning */ for (const l of city.lines) if (l.edge.two && !l.edge.priv && !l.edge.one && !l.edge.tun && l.back && (l.b - l.a > 480 || !l.node && l.b - l.a > 120)) { const n = Math.max(1, Math.round((l.b - l.a - 160) / 260)), L = []; for (let i = 0; i < n; i++) L.push(spot(l, Math.round(l.a + 80 + Math.max(0, l.b - l.a - 160) * (i + .5) / n))); if (!l.node) L.push(spot(l, Math.round(l.b - 34))); /* and before a dead end rather than in it */ spins.set(l, L); for (const u of L) land.get(l.back).push(u.to); }
    const N = this.N = [], id = new Map(); for (const [l, p] of land) for (const s of p) { let m = id.get(l); if (!m) id.set(l, m = new Map()); if (!m.has(s)) { m.set(s, N.length); N.push({ l, s }); } } const at = (l, s) => id.get(l)?.get(s) ?? -1;
    // everything that can be done from a line: where, what it costs from there, and where it lands
    this.ways = l => { const w = []; for (const u of spins.get(l) || []) w.push({ at: u.at, add: 12 + TURN, n: at(l.back, u.to), k: { u } }); for (const t of l.turns) w.push({ at: t.at, add: Math.PI * t.g.R + TURN, n: at(l.back, t.to), k: { u: t } }); for (const t of l.side) w.push({ at: t.at, add: t.len + LEFT, n: at(t.into, t.to), k: { sd: t } }); const x = city.exits(l); if (!x) { if (l.back) w.push({ at: l.b, add: 90, n: at(l.back, l.back.a), end: 1, k: { end: 1 } }); } else for (const q of x) { const m = q.len || 26; w.push({ at: l.b, add: m + (q.len ? LEFT : q.turn > .6 ? RIGHT : q.turn < -.6 ? LEFT : AHEAD), n: at(q.line, q.at ?? q.line.a), end: 1, k: { x: q.line, to: q.at ?? q.line.a, m } }); } return w; }; this.W = new Map(); for (const l of city.lines) this.W.set(l, this.ways(l));
    this.back = N.map(() => []); N.forEach((a, i) => { for (const w of this.W.get(a.l)) if (w.n >= 0 && (w.end || w.at >= a.s + 3)) this.back[w.n].push([i, w.at - a.s + w.add]); });
  }
  // the answer for a spot: what every landing in the net still has to ride. keep: it will be asked for again
  sol(line, s, keep) {
    let m = this.kept.get(line), q = m?.get(s); if (q) return q; const N = this.N, V = new Float64Array(N.length).fill(1e9), H = []; const push = (c, i) => { let k = H.length; H.push([c, i]); while (k > 0) { const p = (k - 1) >> 1; if (H[p][0] <= c) break; [H[p], H[k]] = [H[k], H[p]]; k = p; } }, pop = () => { const r = H[0], e = H.pop(); if (H.length) { H[0] = e; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; [H[c], H[k]] = [H[k], H[c]]; k = c; } } return r; };
    const tw = line.edge.priv && line.back || null, s2 = tw ? line.len - s : 0; /* in a narrow street it does not matter from which end he comes */ N.forEach((n, i) => { const m = n.l === line ? s - n.s : n.l === tw ? s2 - n.s : -9; if (m > -1.001) { V[i] = Math.max(0, m); push(V[i], i); } }); while (H.length) { const [c, i] = pop(); if (c > V[i]) continue; for (const [j, w] of this.back[i]) if (c + w < V[j] - 1e-9) { V[j] = c + w; push(V[j], j); } }
    q = { line, s, V, tw, s2 }; if (keep) { if (!m) this.kept.set(line, m = new Map()); m.set(s, q); } return q;
  }
  set(line, s) { this.goal = line ? this.sol(line, s) : null; this.c.guide = line ? (l, p) => this.best(l, p) : null; }
  // the cheapest thing to do from metre s of a line: ride up to the goal, turn round at an opening (u), or carry on to the end and take a way out (x)
  best(l, s, g = this.goal, flat = 0) { let b = { cost: 1e9 }, k = null; if (!g) return b; const at = g.line === l ? g.s : g.tw && g.tw === l ? g.s2 : -99; if (at >= s - 1) b = { cost: at - s, here: 1, gs: at }; let c0 = b.cost, W = this.W.get(l); if (!W) this.W.set(l, W = this.ways(l)); /* the wrong way down a one-way street is no part of the net, but he may be there all the same */ for (const w of W) { if (w.n < 0 || (!w.end && w.at < s + 3)) continue; const c = w.at - s + w.add + g.V[w.n]; if (c < c0) { c0 = c; k = w; } } 
    // behind a gate one simply turns round where one is
    if (l.edge.priv && l.back && !b.here && !flat && s < l.b - 9) { const a = Math.min(l.b - 1, Math.ceil((s + 4) / 4) * 4), to = l.len - a, c = a - s + 24 + this.best(l.back, to, g, 1).cost; if (c < c0) return { cost: c, u: spot(l, a) }; }
    return k ? { cost: c0, ...k.k } : b; }
  // honest distance left for a rider, the manoeuvre costs taken back out
  left(R, g = this.goal) { if (!g) return 0; let l = R.line, s = R.ls, m = 0; if (!l) { const S = this.c.path.seg, i = S.indexOf(R.seg), n = S[i + 1]; if (!n) return 0; m = R.seg.s1 - R.s; l = n.line; s = n.e0; } else if (R.seg) { const S = this.c.path.seg, i = S.indexOf(R.seg), q = S[i], n = S[i + 1], e1 = q?.edge ? q.e0 + q.s1 - q.s0 : 0; if (n && !n.edge && S[i + 2]?.edge && q.line === l && e1 < l.b - 2 && s > e1 - 4) { m = Math.max(0, e1 - s) + n.s1 - n.s0; l = S[i + 2].line; s = S[i + 2].e0; } } return m + this.walk(l, s, g); }
  // the same ride, piece by piece. out: called with every stretch of road, and every bend that joins two of them
  walk(l, s, g, out) {
    let m = 0; for (let i = 0; i < 40; i++) { const b = this.best(l, s, g); if (b.here) { out?.(l, s, b.gs, null); return m + b.cost; } let e, w, n, to; if (b.u) { e = b.u.at; w = Math.PI * b.u.g.R; n = b.u.line.back; to = b.u.to; } else if (b.sd) { e = b.sd.at; w = b.sd.len; n = b.sd.into; to = b.sd.to; } else if (b.x) { e = l.b; w = b.m; n = b.x; to = b.to; } else if (b.end) { e = l.b; w = 60; n = l.back; to = l.a; } else return 1e4; out?.(l, s, e, b, w); m += e - s + w; l = n; s = to; } return m;
  }
  // metres by road between two kerbside spots
  between(a, b) { return this.walk(a.line, a.s, this.sol(b.line, b.s, 1)); }
}
