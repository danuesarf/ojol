// Where somebody's loan came to an end there stands a board at the kerb: whose it was, how far he got, and what became of him. The riders of the town leave
// them behind just as everybody else does; theirs follow from the clock (mates.js), the others come from the server (online.js). A hoot on the way past is a salute.
import { DEV } from './device.js';
import { T, U, L_WORLD, clamp, smooth } from './gfx.js';
import { Batch, Loose } from './kit.js';
import { clock, dice, CROWD } from './clock.js';

const COLS = 4, ROWS = 4, TW = 256, TH = 192, FAR = 125, AGE = 2 * 86400; // a board stands for two days
const _o = {};

export class Nisan {
  constructor(game, mates, net) {
    this.g = game; this.m = mates; this.n = net; this.B = []; this.S = []; this.V = []; this.near = []; this.t = 9; this.i = 0; this.told = new Set(); this.saluted = new Set(); this.key = '0|0';
    const c = this.c = document.createElement('canvas'); c.width = COLS * TW; c.height = ROWS * TH; this.x = c.getContext('2d', { willReadFrequently: true }); const t = this.tex = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; this.cell = new Map(); this.free = Array.from({ length: COLS * ROWS }, (_, i) => i);
    // a board on two posts, 1.1 metres wide, seen from both sides. The posts take their colour from a strip under the painting
    const P = [], E = [], I = [], quad = (x0, y0, x1, y1, z, u0, v0, u1, v1, back) => { const n = P.length / 3; for (const [x, y, u, v] of [[x0, y0, u0, v1], [x1, y0, u1, v1], [x1, y1, u1, v0], [x0, y1, u0, v0]]) { P.push(x, y, z); E.push(u, v); } back ? I.push(n, n + 2, n + 1, n, n + 3, n + 2) : I.push(n, n + 1, n + 2, n, n + 2, n + 3); }, S = 168 / TH;
    for (const [z, b] of [[.022, 0], [-.022, 1]]) quad(-.56, .86, .56, 1.62, z, b ? 1 : 0, 0, b ? 0 : 1, S - .01, b); for (const x of [-.36, .36]) for (const [z, b] of [[.02, 0], [-.02, 1]]) { quad(x - .028, 0, x + .028, .87, z, .02, S + .03, .98, .99, b); } quad(-.56, 1.62, .56, 1.625, .022, .02, S + .03, .98, .99, 0);
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); q.setAttribute('aE', new T.BufferAttribute(new Float32Array(E), 2)); q.setIndex(I); q.computeBoundingSphere();
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: t }, uL: { value: 1 } }, vertexShader: `attribute vec2 aE; attribute vec4 iA,iB; varying vec2 vU; varying float vA; void main(){ vU=(aE+iB.xy)/vec2(${COLS}.,${ROWS}.); vA=iB.z*(.80+.20*smoothstep(0.,1.6,position.y)); float c=cos(iA.w),s=sin(iA.w); vec3 p=position; p.x+=p.y*iB.w; gl_Position=projectionMatrix*viewMatrix*vec4(iA.xyz+vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s),1.); }`, fragmentShader: 'uniform sampler2D map; uniform float uL; varying vec2 vU; varying float vA; void main(){ gl_FragColor=vec4(texture2D(map,vU).rgb*vA*uL,1.); }' }); this.uL = m.uniforms.uL;
    this.b = DEV.safe ? new Loose(game.g, q, m, L_WORLD, ['iA', 'iB'], 8, null, 0) : new Batch(game.g, q, m, L_WORLD, ['iA', 'iB'], 8); this.I = new T.Matrix4().elements;
  }
  // painted by hand: a scrap of plywood for a bike that was taken back, a white one with a red cross for a rider who was taken away
  paint(q) {
    let i = this.cell.get(q.k); if (i !== undefined) return i; if (!this.free.length) { for (const [k, j] of this.cell) if (!this.near.some(n => n.k === k)) { this.cell.delete(k); this.free.push(j); break; } if (!this.free.length) return -1; } i = this.free.shift(); this.cell.set(q.k, i); const g = this.x, x = i % COLS * TW, y = Math.floor(i / COLS) * TH, r = n => dice(q.s, n), ill = q.w === 'rs', H = 168;
    g.save(); g.beginPath(); g.rect(x, y, TW, TH); g.clip(); g.fillStyle = ill ? '#e9e6dc' : ['#c8a468', '#b98f55', '#d2b27a'][Math.floor(r(1) * 3)]; g.fillRect(x, y, TW, H); g.globalAlpha = .16; g.strokeStyle = ill ? '#8d8a7e' : '#5b3a17'; for (let k = 0; k < 13; k++) { const v = y + H * (k + r(10 + k)) / 13; g.lineWidth = .6 + 2 * r(30 + k); g.beginPath(); g.moveTo(x, v); g.bezierCurveTo(x + TW * .3, v + 9 * r(50 + k) - 4, x + TW * .7, v - 9 * r(70 + k) + 4, x + TW, v + 3); g.stroke(); } g.globalAlpha = .28; g.fillStyle = '#3b2a14'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + TW * r(90 + k), y + H * r(95 + k), 4 + 22 * r(100 + k), 2 + 5 * r(105 + k), 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = '#6d5233'; g.fillRect(x, y + H, TW, TH - H); const ink = ill ? '#b3201c' : '#1d1a16'; g.textAlign = 'center'; g.textBaseline = 'middle'; const write = (t, py, size, wide, col, a) => { g.save(); g.translate(x + TW / 2 + (r(120) - .5) * 6, y + py); g.rotate(a); g.font = `800 ${size}px Overpass,Arial,sans-serif`; g.fillStyle = col; g.fillText(t, 0, 0, wide); g.globalAlpha = .45; g.fillText(t, .9, .7, wide); g.restore(); };
    if (ill) { g.fillStyle = '#b3201c'; g.fillRect(x, y + 10, TW, 41); } write(ill ? 'MASUK RUMAH SAKIT' : 'MOTOR DITARIK', 32, ill ? 22 : 25, 222, ill ? '#fff' : ink, 0); write(q.n, 87, 47, 232, ink, (r(121) - .5) * .05); write(`cicilan ke-${q.c + 1}`, 137, 27, 210, ill ? '#2b2925' : '#8c1f16', (r(122) - .5) * .06);
    g.fillStyle = 'rgba(60,60,60,.8)'; for (const [a, b] of [[12, 12], [TW - 12, 12], [12, H - 12], [TW - 12, H - 12]]) { g.beginPath(); g.arc(x + a, y + b, 3.4, 0, 7); g.fill(); } g.restore(); this.g.g.patch(this.tex, x, y, TW, TH); return i;
  }
  // to the kerb with it
  put(q) { const c = this.g.city, k = c.kerb(q.x, q.z); if (!k) return null; const l = k.line; let s = clamp(k.s + (dice(q.s, 5) - .5) * 14, l.a + 26, l.b - 32); for (const c of l.cuts || []) if (s > c.s0 - 4 && s < c.s1 + 4) s = c.s1 + 5; const o = l.at(s, _o), d = -l.edge.hw - 1.35 - .5 * dice(q.s, 6); return { ...q, x: o.x + Math.cos(o.th) * d, z: o.z + Math.sin(o.th) * d, a: Math.PI - o.th + (dice(q.s, 7) - .5) * .5 - .22, tilt: (dice(q.s, 8) - .5) * .13, y: .10 }; }
  // everything that stands about now. The town's own are looked up in turn, one every time round, the server's come in one lot
  gather() {
    const t = clock.now(), i = this.i = (this.i + 1) % CROWD, q = this.m.fell(i, t); if (!q) this.B[i] = null; else if (this.B[i]?.k !== q.k) this.B[i] = this.put(q);
    const G = this.n?.graves || [], key = G.length + '|' + (G[0]?.t || 0); if (key === this.key) return; this.key = key; this.V = []; this.S = G.filter(q => t - q.t < AGE && q.t - t < 60).map(q => { const s = Math.floor(q.t * 1000) & 0x3fffffff; return this.put({ ...q, s, k: `s${s}` }); }).filter(q => q);
  }
  // one that is only a moment old, until the server has it on its list
  add(q) { this.nr = (this.nr || 0) + 1; const s = Math.floor(clock.now() * 1000) + this.nr * 7919 & 0x3fffffff, p = this.put({ ...q, s, k: `n${s}` }); if (p) this.V.push(p); }

  step(dt, R, game) {
    if ((this.t += dt) < .3) return; this.t = 0; if (game.mode === 'menu') { this.near.length = 0; return; } this.gather(); const N = this.near; N.length = 0; for (const L of [this.B, this.S, this.V]) for (const q of L) { if (!q) continue; q.d = Math.hypot(q.x - R.x, q.z - R.z); if (q.d < FAR) N.push(q); } N.sort((a, b) => a.d - b.d); if (N.length > 8) N.length = 8;
    const q = N[0]; if (q && q.d < 15 && game.mode === 'ride' && !R.crash && Math.abs(R.v) < 13 && !this.told.has(q.k) && !(this.hush > clock.now())) { this.told.add(q.k); this.hush = clock.now() + 45; this.hear?.('nisan', q); }
  }
  // two short ones for a colleague
  horn(R) { const q = this.near[0]; if (!q || Math.hypot(q.x - R.x, q.z - R.z) > 22 || this.saluted.has(q.k)) return; this.saluted.add(q.k); this.told.add(q.k); this.hear?.('hormat', q); }
  draw(R, dt, game) {
    const B = this.b, O = game.city.origin, a = this.qa ??= [0, 0, 0, 0], b = this.qb ??= [0, 0, 0, 0], night = U.uNight.value, fx = Math.sin(R.hd), fz = -Math.cos(R.hd); this.uL.value = game.g.post?.uExpo ? 1 / Math.max(.05, game.g.post.uExpo.value) : 1; B.begin(); if (game.mode !== 'menu') for (const q of this.near) { const i = this.paint(q); if (i < 0) continue; const dx = q.x - R.x, dz = q.z - R.z, f = dx * fx + dz * fz, d = Math.hypot(dx, dz), lamp = night * smooth(34, 7, d) * smooth(.80, .97, f / Math.max(1, d)); a[0] = q.x - O.x; a[1] = q.y - O.y; a[2] = q.z - O.z; a[3] = q.a; b[0] = i % COLS; b[1] = Math.floor(i / COLS); b[2] = (.80 - .16 * U.uWet.value) * (1 - night) + night * .10 + .62 * lamp; b[3] = q.tilt; if (DEV.safe) B.push(0, a, b); else B.push(this.I, a, b); } B.end();
  }
}
