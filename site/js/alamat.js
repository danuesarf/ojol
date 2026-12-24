import { utara } from './tanah.js';
import { rng } from './gfx.js';
import { WARUNG, TOKO, ISI, TETANGGA, ENAK } from './plang.js';

// The town by address: clusters with a guard at the gate, rows of shops with a lane of their own to park along, malls with a corner where the ojol wait.
// What a road is called, which boulevard it leaves and on which side; who lives or trades along it.
const K = (n, fw, bk, o = {}) => ({ n, fw, bk, hw: 3.1, med: 0, two: 1, priv: 'klaster', ...o }), R = (n, bk, o = {}) => ({ n, fw: n, bk, hw: 2.8, med: 0, two: 1, one: 1, priv: 'ruko', ...o }), M = (n, bk, o = {}) => ({ n, fw: n, bk, hw: 3.2, med: 0, two: 1, one: 1, priv: 'mal', ...o });
export const KROAD = {
  alvG: K('Jl. Foresta Raya', 'Allevare', 'Bumi Foresta', { hw: 3.5 }), alvE: K('Allevare Timur', 'Blok A', 'Gerbang'), alvS: K('Allevare Utama', 'Blok C', 'Gerbang'), alvW: K('Allevare Barat', 'Blok D', 'Gerbang'),
  giaG: K('Jl. Giardina', 'Giardina', 'Bumi Foresta', { hw: 3.5 }), giaN: K('Giardina Utama', 'Blok F', 'Gerbang'), giaL: K('Giardina Lingkar', 'Blok E', 'Gerbang'), giaE: K('Giardina Timur', 'Blok G', 'Gerbang'),
  nvG: K('Nava Park Boulevard', 'Lakewood', 'Bumi Foresta', { hw: 3.9 }), nvL: K('Lakewood', 'Lakewood', 'Gerbang'),
  ulG: K('Jl. Ultimo', 'Ultimo', 'Raya Utama', { hw: 3.5 }), ulW: K('Ultimo Barat', 'Blok K', 'Gerbang'), ulE: K('Ultimo Timur', 'Blok L', 'Gerbang'),
  natG: K('Jl. Naturale', 'Naturale', 'Raya Utama', { hw: 3.5 }), natM: K('Naturale Utama', 'Blok N', 'Gerbang'), natN: K('Naturale Lingkar', 'Blok M', 'Gerbang'), natE: K('Naturale Timur', 'Blok P', 'Gerbang'),
  smG: K('Jl. simpliCity', 'simpliCity', 'Raya Utama', { hw: 3.5 }), smL: K('simpliCity Utama', 'simpliCity', 'Gerbang'),
  vvG: K('Jl. Verdant View', 'Verdant View', 'Horizon Broadway', { hw: 3.5 }), vvS: K('Verdant Utama', 'Blok T', 'Gerbang'), vvA: K('Verdant 1 Barat', 'Blok R', 'Gerbang'), vvB: K('Verdant 1 Timur', 'Blok S', 'Gerbang'), vvC: K('Verdant 2 Barat', 'Blok T', 'Gerbang'), vvD: K('Verdant 2 Timur', 'Blok U', 'Gerbang'),
  etG: K('Jl. Eternity', 'Eternity', 'Horizon Broadway', { hw: 3.5 }), etL: K('Eternity Lingkar', 'Eternity', 'Gerbang'),
  rkA: R('Icon Business Park', 'Raya Utama'), rkB: R('Ruko The Icon', 'Damai Foresta'), rkC: R('Ruko Boulevard Utara', 'Boulevard Utara'),
  mlA: M('AEON Mall', 'CBD II'), mlB: M('The Breeze', 'BSD Grand Boulevard', { one: 0, hw: 3.4 }), mlQ: M('QBig', 'Raya Utama'),
};
export const KLINK = { alvG: ['@', 'cA1'], alvE: ['cA1', 'cA2'], alvS: ['cA1', 'cA2'], alvW: ['cA2', 0], giaG: ['@', 'cG1'], giaN: ['cG1', 'cG2'], giaL: ['cG1', 'cG2'], giaE: ['cG2', 0], nvG: ['@', 'cN1'], nvL: ['cN1', 'cN1'], ulG: ['@', 'cU1'], ulW: ['cU1', 0], ulE: ['cU1', 0], natG: ['@', 'cT1'], natM: ['cT1', 'cT2'], natN: ['cT1', 'cT2'], natE: ['cT2', 0], smG: ['@', 'cS1'], smL: ['cS1', 'cS1'], vvG: ['@', 'cV1'], vvS: ['cV1', 'cV2'], vvA: ['cV1', 0], vvB: ['cV1', 0], vvC: ['cV2', 0], vvD: ['cV2', 0], etG: ['@', 'cE1'], etL: ['cE1', 'cE1'], rkA: ['@', '@'], rkB: ['@', '@'], rkC: ['@', '@'], mlA: ['@', '@'], mlB: ['@', 0], mlQ: ['@', '@'] };
// [boulevard, direction, street, which end, side, metres along the street at which it is clear of the boulevard (worked out where nothing is given)]
export const KSIDE = [['bumi', 1, 'alvG', 'a', -1], ['bumi', 1, 'giaG', 'a', -1], ['bumi', -1, 'nvG', 'a', -1], ['utamaN', -1, 'ulG', 'a', -1], ['utamaN', -1, 'natG', 'a', -1], ['utamaS', 1, 'smG', 'a', -1], ['icon', -1, 'vvG', 'a', -1], ['icon', -1, 'etG', 'a', -1],
  ['utamaZ', 1, 'rkA', 'a', -1, 9], ['utamaZ', 1, 'rkA', 'b', -1, 9], ['damaiZ', -1, 'rkB', 'a', -1, 9], ['damaiZ', -1, 'rkB', 'b', -1, 9], ['utaraT', -1, 'rkC', 'a', -1, 9], ['utaraT', -1, 'rkC', 'b', -1, 9],
  ['cbdA', -1, 'mlA', 'a', -1], ['cbdA', -1, 'mlA', 'b', -1], ['grandT', -1, 'mlB', 'a', -1], ['utamaA', 1, 'mlQ', 'a', -1], ['utamaA', 1, 'mlQ', 'b', -1]];

// gate: the road it stands on and how far along it (metres on the way in). rumah: which house design, lot: metres from one front door to the next, blok: the letter of each street
export const KLUSTER = {
  alv: { n: 'Allevare', gate: ['alvG', 143.5], rumah: 'rumahTropis', dinding: [0xece8de, 0xe2dccd, 0xf0eee8], atap: 0x4a4b4d, lot: 10.4, blok: { alvE: 'A', alvS: 'B', alvW: 'C' }, taman: [['alvE', -1, 0, 140]] },
  gia: { n: 'Giardina', gate: ['giaG', 41], rumah: 'rumahKlasik', dinding: [0xe9e1cf, 0xdfd6c3, 0xefe9dc], atap: 0x7b4d3a, lot: 10.4, blok: { giaG: 'D', giaN: 'E', giaL: 'F', giaE: 'G' } },
  nav: { n: 'Lakewood', gate: ['nvG', 58], rumah: 'rumahBSD', dinding: [0xeeece5, 0xe4e1d8, 0xf1efe9], atap: 0x6b675f, lot: 11.4, blok: { nvL: 'L' }, taman: [['nvL', 1, 0, 150], ['nvL', -1, 500, 570]] },
  ult: { n: 'Ultimo', gate: ['ulG', 35], rumah: 'rumahBSD', dinding: [0xe9e6de, 0xd9d5ca, 0xe6e2da], atap: 0x9a8770, lot: 11.6, blok: { ulG: 'H', ulW: 'J', ulE: 'K' } },
  nat: { n: 'Naturale', gate: ['natG', 32], rumah: 'rumahTropis', dinding: [0xe6dcc6, 0xefe6d3, 0xddd2ba], atap: 0x5a524b, lot: 10.2, blok: { natM: 'M', natN: 'N', natE: 'P' } },
  sim: { n: 'simpliCity', gate: ['smG', 21.5], rumah: 'rumahBSD', dinding: [0xf1efe9, 0xe4e1d8, 0xd8d4c8], atap: 0x74443a, lot: 8.5, blok: { smL: 'S' } },
  ver: { n: 'Verdant View', gate: ['vvG', 31], rumah: 'rumahKlasik', dinding: [0xefe9dc, 0xe4d6bd, 0xe9e1cf], atap: 0x5d463a, lot: 10, blok: { vvA: 'R', vvB: 'T', vvC: 'U', vvD: 'V' } },
  ete: { n: 'Eternity', gate: ['etG', 38], rumah: 'rumahKlasik', dinding: [0xece4d2, 0xdfd6c3, 0xf0e8d8], atap: 0x55514c, lot: 10.8, blok: { etL: 'W' } },
};
// rows of shops: the line their fronts stand on, how wide one is, how high, wall and trim, and the lane one parks along (without one: at the kerb of the street itself)
export const RUKO = [
  { n: 'Icon Business Park', b: 'A', lane: 'rkA', w: 6.1, h: 4, A: 0xe9dfc8, B: 0x4a3424, p: [[-458.4, 1811.5], [-458.4, 1863.5]] }, { n: 'Icon Business Park', b: 'B', lane: 'rkA', w: 6.1, h: 4, A: 0xe9dfc8, B: 0x4a3424, p: [[-458.6, 1868], [-436.4, 1973]] }, { n: 'Icon Business Park', b: 'C', w: 6.1, h: 4, A: 0xe9dfc8, B: 0x4a3424, p: [[-435.6, 1977], [-426.4, 2019]] },
  { n: 'Ruko The Icon', b: 'D', lane: 'rkB', w: 5.7, h: 4, A: 0xefece4, B: 0x5b6063, p: [[358.6, 1502], [371.4, 1555]] }, { n: 'Ruko The Icon', b: 'E', lane: 'rkB', w: 5.7, h: 4, A: 0xefece4, B: 0x5b6063, p: [[373.6, 1558.5], [395, 1611.5]] }, { n: 'Ruko The Icon', b: 'F', lane: 'rkB', w: 5.7, h: 4, A: 0xefece4, B: 0x5b6063, p: [[397.4, 1614], [417, 1655]] },
  // Foresta Business Loft: along Raya Utama (1 and 2) and Boulevard Utara (5 and 6), fronts a little way back from the kerb, traced off the map building by building
  ...[['Foresta Business Loft 1', 'K', 0xe4dfd3, 0x4e4a45, [[-873, -618], [-862, -548]]], ['Foresta Business Loft 1', 'K', 0xe4dfd3, 0x4e4a45, [[-858, -540], [-845, -478]]], ['Foresta Business Loft 1', 'K', 0xe4dfd3, 0x4e4a45, [[-842, -470], [-826, -400]]], ['Foresta Business Loft 1', 'K', 0xe4dfd3, 0x4e4a45, [[-824, -390], [-810, -305]]],
    ['Foresta Business Loft 2', 'L', 0xe9e2d2, 0x7a5a44, [[-921, -1040], [-927, -960]]], ['Foresta Business Loft 2', 'L', 0xe9e2d2, 0x7a5a44, [[-925, -948], [-918, -880]]], ['Foresta Business Loft 2', 'L', 0xe9e2d2, 0x7a5a44, [[-913, -845], [-904, -780]]], ['Foresta Business Loft 2', 'L', 0xe9e2d2, 0x7a5a44, [[-900, -760], [-884, -668]]],
    ['Foresta Business Loft 5', 'M', 0xefece3, 0xcfc8b8, [[-770, -1412], [-645, -1377]]], ['Foresta Business Loft 5', 'M', 0xefece3, 0xcfc8b8, [[-622, -1368], [-548, -1341]]], ['Foresta Business Loft 5', 'M', 0xefece3, 0xcfc8b8, [[-540, -1338], [-447, -1302]]], ['Foresta Business Loft 5', 'M', 0xefece3, 0xcfc8b8, [[-440, -1300], [-362, -1277]]],
    ['Foresta Business Loft 6', 'N', 0xd6c7ab, 0xb3a285, [[-333, -1268], [-262, -1248]]], ['Foresta Business Loft 6', 'N', 0xd6c7ab, 0xb3a285, [[-255, -1246], [-118, -1216]]], ['Foresta Business Loft 6', 'N', 0xd6c7ab, 0xb3a285, [[-1.4, -1172], [70.3, -1164.4]]]].map(([n, b, A, B, p]) => ({ n, b, w: 6.4, h: 4, A, B, p })),
  { n: 'Ruko Boulevard Utara', b: 'G', lane: 'rkC', w: 6, h: 4, A: 0xdccdb0, B: 0x8a7a62, p: [[485, -1226], [458, -1215.5], [440, -1209.4], [398, -1194.6]] }, { n: 'Ruko Boulevard Utara', b: 'H', lane: 'rkC', w: 6, h: 4, A: 0xdccdb0, B: 0x8a7a62, p: [[394, -1193.4], [365, -1184.6], [345, -1180.4], [318, -1175.6]] }, { n: 'Ruko Boulevard Utara', b: 'J', lane: 'rkC', w: 6, h: 4, A: 0xdccdb0, B: 0x8a7a62, p: [[314, -1175], [255, -1170.6], [194, -1169.6]] },
];
const NUM = Array.from({ length: 90 }, (_, i) => i + 1).filter(n => n !== 4 && n !== 13 && n !== 14 && n !== 24); // nobody here lives at number four, thirteen or fourteen
const inside = (p, x, z) => { let c = false; for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const corners = (x, z, r, w, f, b) => { const s = Math.sin(r), c = Math.cos(r); return [[-w, f], [w, f], [w, -b], [-w, -b], [0, f], [0, -b], [w, 0], [-w, 0], [0, 0]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]); }; // of something that faces r, w to either side, f in front, b behind
const cross = (A, B) => { const dx = A[8][0] - B[8][0], dz = A[8][1] - B[8][1], ra = A.r_ ??= Math.max(...[0, 1, 2, 3].map(i => Math.hypot(A[i][0] - A[8][0], A[i][1] - A[8][1]))), rb = B.r_ ??= Math.max(...[0, 1, 2, 3].map(i => Math.hypot(B[i][0] - B[8][0], B[i][1] - B[8][1]))); if (dx * dx + dz * dz > (ra + rb) ** 2) return false; for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][0] - P[i][0], nz = P[i + 1][1] - P[i][1], m = q => q[0] * nx + q[1] * nz, a = P.slice(0, 4).map(m), b = Q.slice(0, 4).map(m); if (Math.max(...a) <= Math.min(...b) + .01 || Math.max(...b) <= Math.min(...a) + .01) return false; } return true; }; // do two boxes overlap

// Puts houses on every lot of the clusters and shops along the lanes, each with its number, and clears away what the map had there. Called once the roads are laid
export function kavling(city, D) {
  const room = (x, z) => city.room(x, z), box = q => { const a = -q[4] * Math.PI / 180; return corners(q[0], q[1], a, q[2] / 2, q[3] / 2, q[3] / 2); }, own = [], o = {}; city.kav = []; city.unit = [];
  // little sheds that stand in the way of a driveway, a guard house of the old kind, parked cars
  const area = p => { let s = 0; for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(s) / 2; }, mid = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [2 * x / p.length, 2 * z / p.length]; };
  const priv = new Set(Object.values(city.E).filter(e => e.priv).map(e => e.id)), near = (x, z, m) => { let b = 99; for (const id of priv) { const e = city.E[id]; if (Math.hypot(e.mid.x[e.mid.x.length >> 1] - x, e.mid.z[e.mid.z.length >> 1] - z) > e.mid.len / 2 + 40) continue; e.mid.near(x, z, o); if (o.s > 0 && o.s < e.mid.len) b = Math.min(b, Math.abs(o.d) - e.hw); if (b < m) break; } return b; };
  const mark = D.lm.map(l => D.blocks[l.b]); D.blocks = D.blocks.filter(b => { if (b.kind === 'ice' || area(b.p) > 420) return true; for (let i = 0; i < b.p.length; i += 2) if (room(b.p[i], b.p[i + 1]) < 0) return false; const [x, z] = mid(b.p); return near(x, z, 3) >= 3; }); D.pos = D.pos.filter(q => near(q[0], q[1], 5) >= 5); D.cars = D.cars.filter(q => (utara(q[0], q[1]) || near(q[0], q[1], 1.6) >= 1.6) && room(q[0], q[1]) > 1.8);
  // ---- the shops
  const count = {}; for (const R of RUKO) {
    let L = 0; const P = R.p, seg = P.slice(1).map((q, i) => { const l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); L += l; return l; }), n = Math.round(L / R.w), w = L / n, ref = R.lane ? city.E[R.lane].mid : null, mp = P[P.length >> 1], kb = ref ? null : city.kerb(mp[0], mp[1]), sd = ref ? (() => { ref.near(mp[0], mp[1], o); const q = ref.at(o.s, {}); return [q.x, q.z]; })() : (() => { const q = kb.line.at(kb.s, {}); return [q.x, q.z]; })(), n0 = count[R.b] || 0; count[R.b] = n0 + n;
    for (let i = 0; i < n; i++) { let s = (i + .5) * w, k = 0; while (k < seg.length - 1 && s > seg[k]) s -= seg[k++]; const a = P[k], b = P[k + 1], ux = (b[0] - a[0]) / seg[k], uz = (b[1] - a[1]) / seg[k], x = a[0] + ux * s, z = a[1] + uz * s; let nx = -uz, nz = ux; if (nx * (sd[0] - mp[0]) + nz * (sd[1] - mp[1]) < 0) { nx = -nx; nz = -nz; } const back = ref ? 0 : Math.max(0, 7.4 - room(x, z)); /* never closer to a boulevard than its footpath */ city.unit.push({ R, blok: R.b, no: NUM[n0 + i], x: x - nx * back, z: z - nz * back, nx, nz, r: Math.atan2(nx, nz), w, i, n, lane: R.lane }); }
  }
  for (const u of city.unit) own.push(corners(u.x, u.z, u.r, u.w / 2 - .05, 0, 12));
  { const U = own.map(c => { const m = c[8]; return [m[0], m[1], c]; }); D.blocks = D.blocks.filter(b => { if (b.kind === 'ice') return true; const L = []; for (let i = 0; i < b.p.length; i += 2) L.push([b.p[i], b.p[i + 1]]); return !U.some(([x, z, c]) => L.some(p => Math.hypot(p[0] - x, p[1] - z) < 60) && (c.some(p => inside(b.p, p[0], p[1])) || L.some(p => inside(c.slice(0, 4).flat(), p[0], p[1])))); }); D.lm.forEach((l, i) => { if (l.b >= 0) l.b = D.blocks.indexOf(mark[i]); }); }
  // ---- the houses
  const main = (x, z, skip) => { let b = 90; const gx = Math.floor(x / 48), gz = Math.floor(z / 48); for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) for (const p of city.grid.get(i + ',' + j) || []) if (!priv.has(p[3]) && p[3] !== skip) b = Math.min(b, Math.hypot(p[0] - x, p[1] - z) - p[2]); return b; }, lots = [], put = (K, key, e, side, s, list) => {
    e.fwd.at(s, o); const d = side * (e.hw + 9.35), x = o.x + Math.cos(o.th) * d, z = o.z + Math.sin(o.th) * d, r = side < 0 ? Math.PI / 2 - o.th : -Math.PI / 2 - o.th, C = corners(x, z, r, K.lot / 2 - .25, 7.6, 5.9);
    if (C.some(p => room(p[0], p[1]) < 1.35) || C.some(p => main(p[0], p[1]) < 9) || own.some(q => cross(C, q)) || D.blocks.some(b => b.kind !== 'ice' && C.some(p => inside(b.p, p[0], p[1])))) return; own.push(C); const q = { k: key, e, side, s, x, z, r, w: K.lot }; lots.push(q); list.push(q);
  };
  for (const key in KLUSTER) {
    const K = KLUSTER[key]; for (const id in K.blok) { const e = city.E[id], s0 = id === K.gate[0] ? K.gate[1] + 16 : e.fwd.a - 3, s1 = e.fwd.b + (e.b ? 3 : -1); for (const side of [-1, 1]) { const list = [], w = K.lot; for (let s = s0 + w / 2; s < s1 - w / 2; s += 1.2) { if (K.taman?.some(t => t[0] === id && t[1] === side && s > t[2] && s < t[3])) continue; const n = list.length; put(K, key, e, side, s, list); if (list.length > n) s += w - 1.2; } list.forEach((q, i) => { q.blok = K.blok[id] + (side < 0 ? 1 : 2); q.no = NUM[i]; }); } }
  }
  city.kav = lots;
  // what the map knew of houses and shops there gives way, house by house
  const dry = q => { const a = q[4] * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), n = Math.ceil(q[2] / 7); for (let i = 0; i <= n; i++) for (const v of [-.5, 0, .5]) { const u = (i / n - .5) * q[2], w = v * q[3]; const X = q[0] + cs * u - sn * w, Z = q[1] + sn * u + cs * w; if (room(X, Z) < 1.6 || main(X, Z, 'jaha') < 5.4) return false; } return true; }; // no part of it on a road, and room for the footpath and its hedge along a boulevard
  const keep = (L, len, dep) => L.flatMap(q => { const far = utara(q[0], q[1]) /* no cluster of ours up there */, B = far ? null : box(q); if ((far || !own.some(c => cross(B, c)) && near(q[0], q[1], 14) >= Math.min(14, q[3] / 2 + 5)) && dry(q)) return [q]; const [x, z, w, d, deg] = q, a = deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), n = Math.max(1, Math.round(w / len)), u = w / n, two = d > dep * 1.75, out = []; for (const s of two ? [1, -1] : [1]) for (let i = 0; i < n; i++) { const lx = (i - (n - 1) / 2) * u, lz = two ? s * d / 4 : 0, h = [x + cs * lx - sn * lz, z + sn * lx + cs * lz, u, two ? d / 2 : d, deg + (s < 0 ? 180 : 0), ...q.slice(5)], C = far ? null : box(h); if ((far || !own.some(c => cross(C, c)) && C.every(p => near(p[0], p[1], 6) >= 6)) && dry(h)) out.push(h); } return out; });
  D.rows = keep(D.rows, 7.8, 10.5); D.shops = keep(D.shops, 16.6, 14); D.kamp = keep(D.kamp, 11, 11); D.trees = D.trees.filter(t => room(t[0], t[1]) > 1.2 && (utara(t[0], t[1]) || !own.some(c => { const m = c[8]; return Math.hypot(m[0] - t[0], m[1] - t[1]) < 9; })));
  for (const q of lots) D.rows.push([q.x, q.z, q.w, 11, -q.r * 180 / Math.PI, q]);
}

// which of the painted signs hangs over bay i of a long row of shops that stands at x,z
export const papan = (x, z, i) => (Math.floor(Math.abs(Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233) * 43758.5453) % 1 * 20) + i * 7) % 20;
// who trades in which shop house: every name once, the rest to let, shut, or an office. Returns those with a name
export function penghuni(city) {
  const r = rng(90210), U = city.unit, L = U.map(u => [r(), u]).sort((a, b) => a[0] - b[0]).map(a => a[1]), names = [...Object.keys(WARUNG).map(n => ({ n, makan: 1, item: WARUNG[n] })), ...Object.keys(TOKO).map(n => ({ n, item: TOKO[n] }))].map(q => [r(), q]).sort((a, b) => a[0] - b[0]).map(a => a[1]), out = [];
  // the rows get their share in turn, so that none is left with nothing but shutters
  // only where one can stop in front of it
  const o = {}; for (const u of U) { const e = city.E[u.lane], l = e?.fwd; if (!l) { u.ok = 1; continue; } l.near(u.x + u.nx * 1.5, u.z + u.nz * 1.5, o); u.s = o.s; u.ok = o.s > l.a + 17 && o.s < l.b - 9 && Math.abs(o.d) < e.hw + 8; }
  const rows = [...new Set(U.map(u => u.blok))], by = rows.map(b => L.filter(u => u.blok === b && u.ok)); let i = 0; while (names.length && by.some(b => b.length)) { const b = by[i++ % by.length], u = b.pop(); if (!u) continue; const s = names.pop(); u.shop = { n: s.n, a: `${u.blok} ${u.no}`, makan: s.makan, item: s.item, u }; u.t = s.makan && !/Boba|Donat|Kopi|Croffle|Ramen/.test(s.n) ? 'rukoM' : 'rukoU'; out.push(u.shop); }
  for (const u of U) if (!u.shop) { const v = r(), w = r(); if (v < .20) { u.isi = ISI[v < .10 ? 1 : v < .15 ? 2 : 3]; u.t = 'rukoT'; } else if (v < .32) { u.isi = ISI[[0, 4, 5, 6, 7, 8, 9][Math.floor(w * 7)]]; u.t = v < .25 ? 'rukoT' : 'rukoU'; } else { const i = Math.floor(w * TETANGGA.length); u.isi = TETANGGA[i]; u.t = v > .90 ? 'rukoT' : i < ENAK && i > 1 ? 'rukoM' : 'rukoU'; } } city.toko = out; return out;
}
// Everything loose that belongs to a gate, a parking lane or a pickup corner. add: puts it with the road it stands at, item: makes it (verge.js)
export function perabotan(city, add, item) {
  const P = city.plang.id, o = {}, HP = Math.PI / 2; for (const u of city.unit) { u.sign = u.shop ? u.shop.sign : P[u.isi]; const c = Math.cos(u.r), s = Math.sin(u.r); u.sisi = [-1, 1].filter(d => { const x = u.x + c * d * u.w, z = u.z - s * d * u.w; return !city.unit.some(v => v !== u && Math.abs(v.x - x) < 2.4 && Math.abs(v.z - z) < 2.4) && city.room(u.x + c * d * (u.w / 2 + 3) - u.nx * 5, u.z - s * d * (u.w / 2 + 3) - u.nz * 5) > 0; }); } /* the last of a row has a bare wall at its side */ city.data.unit = city.unit.map(u => [u.x, u.z, u]);
  // u: metres right of the middle of the road, looking the way it was drawn, v: metres back along it, r: turned from facing whoever comes
  const at = (e, s) => (t, u, v, r = 0, q = {}) => { e.fwd.at(s - v, o); return add(e, item(t, o.x + Math.cos(o.th) * u, q.y ?? .12, o.z + Math.sin(o.th) * u, -o.th + r, q)); };
  city.gerbang = []; for (const k in KLUSTER) {
    const K = KLUSTER[k], e = city.E[K.gate[0]], s = K.gate[1], A = e.hw, put = at(e, s), nav = k === 'nav', ikon = /sim|ver|ete/.test(k); put(nav ? 'posNava' : ikon ? 'posIkon' : 'posForesta', -A - 2.45, -.7); put('palangT', -A - .34, 0); put('palangT', A + .34, 0); put('papanTamu', -A - .95, 7.2, 0, { D: [P.KTP, -1, -1, -1] }); put('papanTamu', A + 1.3, 6.2, 0, { D: [P.PERHATIAN, -1, -1, -1] }); put('rambuK', -A - .8, 13, 0, { D: [P.V20, -1, -1, -1] }); put('mejaSatpam', A + 1.15, .9, -Math.PI / 2); if (k !== 'nat') for (const u of [-A * .5, A * .5]) put('sorotG', u, .3, 0); else for (const u of [-A - 1.5, A + 1.5]) put('lampuTaman', u, 2.2);
    const G = ikon ? 'pagarJeruji' : 'pagarRanting'; put(G, -A - .75, 3.6, Math.PI / 2 + .12); put(G, A + .75, 3.6, Math.PI / 2 - .12); put('tongSampah', A + 1.0, -2.4, -Math.PI / 2); city.gerbang.push({ k, n: K.n, e, s, jenis: 'ktp' });
  }
  // humps across the streets behind the gates, between two driveways wherever that can be had
  city.polisi = []; for (const id in city.E) { const e = city.E[id]; if (!e.priv || /^(rk|ml)/.test(id)) continue; const G = city.gerbang.find(q => q.e === e), a = Math.max(e.fwd.a + 12, G ? G.s + 20 : 0), b = e.fwd.b - 12, n = Math.round((b - a) / 90), V = city.kav.filter(k => k.e === e); if (b - a < 34) continue; for (let i = 0; i < Math.max(1, n); i++) { const s0 = a + (i + .5) * (b - a) / Math.max(1, n); let s = s0, m = -1; for (let q = s0 - 13; q <= s0 + 13; q += .5) { if (q < a || q > b) continue; const f = V.reduce((w, k) => Math.min(w, Math.abs(k.s - q)), 5) - Math.abs(q - s0) * .04; if (f > m) { m = f; s = q; } } at(e, s)('polisiTidur', 0, 0, 0, { y: -.016, sx: 2 * e.hw - .06 }); city.polisi.push({ e, s, f: null, r: null }); } }
  // the parking lanes: a machine on the left, booms from both kerbs, a booth where one pays
  for (const k of ['rkA', 'rkB', 'rkC']) {
    const e = city.E[k], l = e.fwd, A = e.hw, s = l.a + 9.5, s2 = l.b - 1.5; for (const q of [s, s2]) { const put = at(e, q); put('palangT', -A - .34, 0); put('palangT', A + .34, 0); }
    at(e, s)('mesinKarcis', -A - .38, .98, 0, { D: [P.P, -1, -1, -1] }); at(e, s)('papanTamu', A + 1.0, .9, 0, { D: [P.TARIF, -1, -1, -1] }); at(e, s2)('posKarcis', -A - 1.30, .75); city.gerbang.push({ k, n: e.n, e, s, s2, jenis: 'karcis' });
  }
  // the corners of the malls where the ojol wait: [lane, metres along it, the main door]
  city.pangkal = []; for (const [k, s, lb] of [['mlA', 128, 108], ['mlQ', 131, 150], ['mlB', 250, 0]]) {
    const e = city.E[k], A = e.hw, put = at(e, s); put('shelterOjol', -A - .42, 0, HP, { D: [P.OJOL, -1, P.OJOLB, -1] }); for (const v of [-3.2, 0, 3.2]) put('lantaiOjol', -A + 1.35, v, HP, { y: -.022, D: [P.LANTAI, -1, -1, -1] }); if (lb) at(e, lb)('lobi', -A - 3.9, 0, HP, { D: [P.LOBI, -1, -1, -1], y: 0 }); city.pangkal.push({ k, e, s, lobi: lb });
  }
  return city.gerbang;
}
