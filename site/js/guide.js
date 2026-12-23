// Finds the way: metres still to ride from anywhere in the net to one spot at the kerb, turning round at the real openings where that is shorter.
const TURN = 45, RIGHT = 40, LEFT = 12, AHEAD = 22; // what a manoeuvre is worth in metres
export class Guide {
  constructor(city) { this.c = city; this.goal = null; this.land = new Map(); for (const l of city.lines) this.land.set(l, [l.a]); for (const l of city.lines) { for (const t of l.turns) this.land.get(l.back).push(t.to); if (l.join) this.land.get(l.join.line).push(l.join.at); } this.V = new Map(); }
  set(line, s) { this.goal = line ? { line, s } : null; if (line) this.solve(); this.c.guide = line ? (l, p) => this.best(l, p) : null; }
  val(l, s) { return this.V.get(l)?.get(s) ?? 1e9; }
  // the cheapest thing to do from metre s of a line: ride up to the goal, turn round at an opening (u), or carry on to the end and take a way out (x)
  best(l, s) {
    const g = this.goal; let b = { cost: 1e9 }; if (!g) return b; if (g.line === l && g.s >= s - 1) b = { cost: g.s - s, here: 1 };
    for (const t of l.turns) { if (t.at < s + 3) continue; const c = t.at - s + Math.PI * t.g.R + TURN + this.val(l.back, t.to); if (c < b.cost) b = { cost: c, u: t }; }
    for (const t of l.side) { if (t.at < s + 3) continue; const c = t.at - s + t.len + LEFT + this.val(t.into, t.to); if (c < b.cost) b = { cost: c, sd: t }; }
    const x = this.c.exits(l), e = l.b - s; if (!x) { const c = e + 90 + this.val(l.back, l.back.a); if (c < b.cost) b = { cost: c, end: 1 }; } else for (const q of x) { const m = q.len || 26, c = e + m + (q.len ? LEFT : q.turn > .6 ? RIGHT : q.turn < -.6 ? LEFT : AHEAD) + this.val(q.line, q.at ?? q.line.a); if (c < b.cost) b = { cost: c, x: q.line, to: q.at ?? q.line.a, m }; } return b;
  }
  solve() { const V = this.V; V.clear(); for (const [l, p] of this.land) V.set(l, new Map(p.map(s => [s, 1e9]))); for (let i = 0, ch = true; ch && i < 60; i++) { ch = false; for (const [l, p] of this.land) for (const s of p) { const c = this.best(l, s).cost; if (c < this.val(l, s) - .01) { V.get(l).set(s, c); ch = true; } } } }
  // honest distance left for a rider, the manoeuvre costs taken back out
  left(R) { if (!this.goal) return 0; let l = R.line, s = R.ls, m = 0; if (!l) { const S = this.c.path.seg, i = S.indexOf(R.seg), n = S[i + 1]; if (!n) return 0; m = R.seg.s1 - R.s; l = n.line; s = n.e0; } else if (R.seg) { const S = this.c.path.seg, i = S.indexOf(R.seg), q = S[i], n = S[i + 1], e1 = q?.edge ? q.e0 + q.s1 - q.s0 : 0; if (n && !n.edge && S[i + 2]?.edge && q.line === l && e1 < l.b - 2 && s > e1 - 4) { m = Math.max(0, e1 - s) + n.s1 - n.s0; l = S[i + 2].line; s = S[i + 2].e0; } } for (let i = 0; i < 40; i++) { const b = this.best(l, s); if (b.here) return m + b.cost; if (b.u) { m += b.u.at - s + Math.PI * b.u.g.R; l = b.u.line.back; s = b.u.to; } else if (b.sd) { m += b.sd.at - s + b.sd.len; l = b.sd.into; s = b.sd.to; } else if (b.x) { m += l.b - s + b.m; l = b.x; s = b.to; } else if (b.end) { m += l.b - s + 60; l = l.back; s = l.a; } else return 1e4; } return m; }
  // metres by road between two kerbside spots
  between(a, b) { const g = this.goal; this.goal = b; this.solve(); const c = this.left({ line: a.line, ls: a.s, seg: null }); this.goal = g; if (g) this.solve(); return c; }
}
