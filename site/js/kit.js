// The shared box of parts: ground, haze, plants and street props, each drawn many times from one mesh.
import { DEV } from './device.js';
import { T, L_WORLD, L_BACK, uberMaterial, depthMaterial } from './gfx.js';
import { groundMaterial, farPlane } from './ground.js';
import { PROPS, PLAIN } from './props.js';
import { PLANTS, plantMaterial, plantDepth } from './plants.js';
import { applyAO, thin } from './geo.js';

// one model drawn many times: a forward set, and a lighter set for the mirrors
export const share = g => { const n = new T.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); return n; };
export class Batch {
  constructor(gfx, geo, mat, layer, attrs, cap, dep, ring = 'live') {
    if (DEV.safe) return new Loose(gfx, geo, mat, layer, attrs, cap, dep); this.gfx = gfx; const w = this.w = 16 + attrs.length * 4, R = this.ring = Ring.of(gfx, ring), { page, at } = R.room(w, cap); this.at = at; this.page = page; this.arr = page.arr; this.names = attrs; this.cap = cap; this.n = 0; this.up = 0;
    this.G = page.buf.map(b => { const g = share(geo); attrs.forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(b, 4, at + 16 + i * 4))); return g; }); this.I = page.buf.map(b => new T.InterleavedBufferAttribute(b, 16, at)); this.g = this.G[0];
    const m = this.mesh = new T.InstancedMesh(this.g, mat, 1); m.instanceMatrix = this.I[0]; m.boundingSphere = new T.Sphere(); m.frustumCulled = false; m.layers.set(layer); m.count = 0; m.nearCount = 0; m.visible = false; R.all.push(this); gfx.scene.add(m); if (dep) gfx.cast(m, dep);
  }
  begin() { this.n = 0; this.near = 0; }
  less() { return this; }
  push(m, ...v) { if (this.n >= this.cap) return; const o = this.at + this.n++ * this.w, a = this.arr; a.set(m, o); for (let k = 0; k < v.length; k++) a.set(v[k], o + 16 + k * 4); }
  mark() { this.near = this.n; }
  end() { const m = this.mesh; m.count = this.up = this.n; m.nearCount = this.near; m.visible = this.n > 0; this.ring.new = true; }
  // gone for good. Only what is its own may be thrown away: where its copies stand is written in a buffer it shares with many others, and whoever throws that away
  // leaves all of those with old numbers in one picture out of three (people and parked bikes flickered after the second crash)
  drop() { const R = this.ring, i = R.all.indexOf(this), m = this.mesh; if (i < 0) return; R.all.splice(i, 1); (this.page.free ??= []).push([this.at, this.cap]); const L = this.gfx.casters, j = L.findIndex(c => c.mesh === m); if (j >= 0) L.splice(j, 1); this.gfx.scene.remove(m); m.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(16), 16); for (const g of this.G) { for (const k of this.names) g.deleteAttribute(k); g.dispose(); } m.dispose(); }
}
// Where all those copies live. One long buffer per layout, kept a few deep and written in turn: a frame never writes into what the chip is still
// drawing from. Two hundred little buffers rewritten in place, sixty times a second, is what a weak driver runs out of memory on
class Ring {
  static of(gfx, name) { gfx.rings ??= {}; return gfx.rings[name] ??= new Ring(name === 'live' ? 3 : 2); }
  constructor(deep) { this.deep = deep; this.k = 0; this.pages = []; this.all = []; this.new = false; }
  room(w, cap) { for (const q of this.pages) { const i = q.w === w && q.free ? q.free.findIndex(f => f[1] === cap) : -1; if (i >= 0) return { page: q, at: q.free.splice(i, 1)[0][0] }; } let p = this.pages.find(q => q.w === w && q.used + cap <= q.cap); if (!p) { const n = Math.max(cap, w > 20 ? 2048 : 6144), arr = new Float32Array(n * w); this.pages.push(p = { w, cap: n, used: 0, arr, buf: Array.from({ length: this.deep }, () => new T.InstancedInterleavedBuffer(arr, w).setUsage(T.DynamicDrawUsage)) }); } const at = p.used * w; p.used += cap; return { page: p, at }; }
  // just before drawing: whatever moved goes into the next buffer in line, together with whatever stood still beside it
  flush() { if (!this.new) return; this.new = false; const k = this.k = (this.k + 1) % this.deep; for (const p of this.pages) { const b = p.buf[k]; b.clearUpdateRanges(); p.any = false; } for (const b of this.all) { if (!b.up) continue; b.page.any = true; b.page.buf[k].addUpdateRange(b.at, b.up * b.w); b.mesh.geometry = b.G[k]; b.mesh.instanceMatrix = b.I[k]; } for (const p of this.pages) if (p.any) p.buf[k].needsUpdate = true; }
}
// The same for chips that give up (safe drawing). No buffer is ever written a second time: whatever moves travels as plain numbers along with the
// draw that needs them, and only for the copies that are in sight. One old driver of this family is known to keep a copy of a buffer for every rewrite until memory runs out
const KIN = new WeakMap(), roomOf = (gfx, mat) => { const gl = gfx.r.getContext(); gfx.vec4s ??= gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS); return Math.min(1024, gfx.vec4s) - 56 - (mat.uniforms.uBn ? 30 : 0) - (mat.uniforms.uRg ? 66 : 0) - (mat.uniforms.uKp ? 28 : 0) - (mat.uniforms.uRect?.value.length || 0); }, LOOKUP = 'vec4 r=uRect[int(id+.5)];';
function kin(gfx, mat, attrs, rows) { // the same material, with each copy's numbers looked up by its number in the draw
  let by = KIN.get(mat); if (!by) KIN.set(mat, by = {}); const key = rows + attrs.join(); if (by[key]) return by[key];
  // little room for numbers: then the table of lettering stays behind, and every copy brings the four places it needs along
  let room = roomOf(gfx, mat), w = rows + attrs.length, text = mat.vertexShader; const rect = room < 130 && text.includes(LOOKUP); if (rect) { room += mat.uniforms.uRect.value.length; text = text.replace(/uniform vec4 uRect\[\d+\];/, '').replace(LOOKUP, `vec4 r=uI[II_+${w}+(aX.z<1.5?0:aX.z<2.5?1:aX.z<3.5?2:3)];`); w += 4; }
  const per = Math.max(1, Math.floor(Math.min(420, room) / w)), m = new T.ShaderMaterial(), u = mat.uniforms; mat.uniforms = {}; m.copy(mat); mat.uniforms = m.uniforms = u;
  m.vertexShader = `uniform vec4 uI[${per * w}];\n#define II_ (gl_InstanceID*${w})\n` + (rows ? '#define USE_INSTANCING\nmat4 imat_(){ int i=II_; vec4 a=uI[i],b=uI[i+1],c=uI[i+2]; return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }\n#define instanceMatrix imat_()\n' : '') + attrs.map((k, i) => `#define ${k} uI[II_+${rows + i}]\n`).join('') + text.replace(/attribute\s+vec4\s+i[A-DT](?:\s*,\s*i[A-DT])*\s*;/g, ''); return by[key] = { m, per, w, rect: rect && u.uRect.value };
}
export class Loose {
  constructor(gfx, geo, mat, layer, attrs, cap, dep, rows = 3) {
    const q = this.q = kin(gfx, mat, attrs, rows); this.gfx = gfx; this.w = q.w * 4; this.rect = q.rect; this.rows = rows; this.names = attrs; this.cap = cap; this.n = this.near = this.up = this.k = 0; this.idle = layer === L_BACK; this.layer = layer; this.D = 0; this.P = [];
    geo.boundingSphere ?? geo.computeBoundingSphere(); const s = geo.boundingSphere; let o = 0; if (geo.attributes.aO) { const a = geo.attributes.aO; for (let i = 0; i < a.count; i++) o = Math.max(o, Math.hypot(a.getX(i), a.getY(i)) * Math.max(1, geo.attributes.aM?.getW(i) || 0)); } this.R = geo.userData.R ?? (s.center.length() + s.radius + o) * 1.08 + .15; /* a shape that another Loose already holds brings its size along */ if (!this.idle) this.f = [0, 1].map(() => ({ a: new Float32Array(cap * this.w), r: new Float32Array(cap) })); this.part(geo); this.g = this.P[0].g; this.g.userData.R = this.R; this.mesh = this.P[0].s[0]; gfx.loose.push(this); if (dep) gfx.cast(this.mesh, dep);
  }
  // the model itself, and a plainer one for whatever stands further off than d metres
  part(geo) { const g = new T.InstancedBufferGeometry(), p = { g, s: [], at: 0, seen: 0, v: geo.attributes.position.count }; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.instanceCount = 0; g.boundingSphere = new T.Sphere(); this.P.push(p); this.slice(p); return p; }
  less(geo, d) { if (geo && !this.idle && this.P.length < 2) { this.part(geo); this.D = d * d; } return this; }
  // one draw holds only so many copies; a crowd takes several
  slice(p) { const j = p.s.length, m = new T.Mesh(p.g, this.q.m); m.sack = this; m.frustumCulled = false; m.visible = false; if (this.mesh) { m.layers.mask = this.mesh.layers.mask; m.renderOrder = this.mesh.renderOrder; } else m.layers.set(this.layer); m.onBeforeRender = (r, s, c, g, mat) => this.load(r, mat, p, j); m.dispose = () => this.drop(); this.gfx.scene.add(m); p.s.push(m); return m; }
  drop() { const L = this.gfx.loose, i = L.indexOf(this); if (i >= 0) L.splice(i, 1); for (const p of this.P) for (const m of p.s) this.gfx.scene.remove(m); }
  begin() { this.n = 0; }
  push(m, ...v) {
    if (this.idle || this.n >= this.cap) return; const F = this.f[this.k], i = this.n++, a = F.a; let o = i * this.w; if (this.rows) { a[o] = m[0]; a[o + 1] = m[4]; a[o + 2] = m[8]; a[o + 3] = m[12]; a[o + 4] = m[1]; a[o + 5] = m[5]; a[o + 6] = m[9]; a[o + 7] = m[13]; a[o + 8] = m[2]; a[o + 9] = m[6]; a[o + 10] = m[10]; a[o + 11] = m[14]; F.r[i] = this.R * Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10])); o += 12; }
    for (let k = 0; k < v.length; k++, o += 4) { const q = v[k]; a[o] = q[0]; a[o + 1] = q[1]; a[o + 2] = q[2]; a[o + 3] = q[3]; }
    if (this.rect) for (let k = 0; k < 4; k++, o += 4) { const q = this.rect[Math.max(0, Math.floor(v[3][k] + .5))]; if (!q) continue; a[o] = q.x; a[o + 1] = q.y; a[o + 2] = q.z; a[o + 3] = q.w; }
  }
  mark() { }
  end() { this.up = this.n; this.k ^= 1; } // what was just filled is shown from now on, and the other half is free to be filled again
  // P: five planes of the view, then the eye. S: where the numbers of this frame are gathered
  sift(P, S) {
    const [p, q] = this.P, w = this.w; p.seen = 0; if (q) q.seen = 0; if (!this.idle && this.up && this.mesh.layers.mask) {
      const F = this.f[this.k ^ 1], a = F.a, R = F.r, out = S.a, far = S.b, D = q ? this.D : 1e12; let o = p.at = S.n, f = 0; for (let i = 0; i < this.up; i++) {
        const b = i * w; let t = 0; if (this.rows) { const x = a[b + 3], y = a[b + 7], z = a[b + 11], r = -R[i]; if (P[0] * x + P[1] * y + P[2] * z + P[3] < r || P[4] * x + P[5] * y + P[6] * z + P[7] < r || P[8] * x + P[9] * y + P[10] * z + P[11] < r || P[12] * x + P[13] * y + P[14] * z + P[15] < r || P[16] * x + P[17] * y + P[18] * z + P[19] < r) continue; const dx = x - P[20], dy = y - P[21], dz = z - P[22], d = dx * dx + dy * dy + dz * dz; if (d > r * r * 122500) continue; t = d > D; }
        if (t) { if (f + w <= far.length) { for (let j = 0; j < w; j++) far[f + j] = a[b + j]; f += w; q.seen++; } } else if (o + w <= out.length) { for (let j = 0; j < w; j++) out[o + j] = a[b + j]; o += w; p.seen++; } }
      if (f && o + f <= out.length) { q.at = o; for (let j = 0; j < f; j++) out[o + j] = far[j]; o += f; } else if (f) q.seen = 0; S.n = o; }
    for (const e of this.P) { const n = Math.ceil(e.seen / this.q.per); while (e.s.length < n) this.slice(e); for (let j = 0; j < e.s.length; j++) { const m = e.s[j]; m.visible = j < n; if (m !== this.mesh && j < n) { m.layers.mask = this.mesh.layers.mask; m.renderOrder = this.mesh.renderOrder; } } S.v += e.seen * e.v; S.c += e.seen; }
  }
  load(r, mat, p, j) { const q = r.properties.get(mat).currentProgram, per = this.q.per, k = q ? Math.min(per, p.seen - j * per) : 0; p.g.instanceCount = Math.max(0, k); if (k < 1) return; const gl = r.getContext(), at = q.at_ ??= gl.getUniformLocation(q.program, 'uI'); gl.useProgram(q.program); gl.uniform4fv(at, this.gfx.sacks.a, p.at + j * per * this.w, k * this.w); }
}
// a plainer model for further off, if melting its small parts together saves anything worth having
export const spare = (g, cell) => { if (!DEV.safe || !g.attributes.aX) return null; const n = g.attributes.position.count; if (n < 90) return null; const r = (g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere)).radius, o = thin(g, cell || (r < 1.6 ? .09 : r < 6 ? .13 : .22)); return o.attributes.position.count < n * .8 ? o : null; };
export const VA = ['iA', 'iB', 'iC', 'iD'];

const USE = ['lampu1', 'lampu2', 'rumahA', 'rumahB', 'warung', 'gerobak', 'tenda', 'umbul', 'tembokBatako', 'masjid', 'tiang'], SMALL = new Set(['rumput', 'ilalang']), GREEN = ['mango', 'broad', 'trembesi', 'rumpun', 'kiara', 'jangkung', 'mahoni', 'tekoma', 'cemara', 'glodokan', 'kelapa', 'pisang', 'semak', 'kembang', 'pangkas', 'pinus', 'rumput', 'ilalang', 'soka', 'lili', 'paris', 'kana', 'palem', 'kipas', 'ketapang', 'kamboja', 'pagarHidup', 'kurma', 'bambu'];
export class Kit {
  constructor(gfx, A) {
    this.g = gfx; this.groundMat = groundMaterial(A.ground); this.far = farPlane(); gfx.scene.add(this.far); this.uPx = { value: .001 }; this.sets_ = {}; // name -> { near, far, back }
    const pm = this.propMat = uberMaterial({ name: 'prop', vehicle: true, prop: true, atlas: { value: A.signs }, rects: { value: A.signRects }, nrect: A.signRects.length }), dep = this.dep = depthMaterial(), fm = this.plantMat = plantMaterial({ map: A.foliage, mapN: A.foliageN }, DEV.aa || (!DEV.safe && gfx.q.msaa > 0)), fd = plantDepth(A.foliage);
    for (const k of USE) { const g = PROPS[k]().build(), cap = /tembok/.test(k) ? 300 : /tiang|lampu|umbul/.test(k) ? 170 : 40; applyAO(g, A.ao?.[k]); const lo = PLAIN[k]?.().build(); this.sets_[k] = { near: new Batch(gfx, g, pm, L_WORLD, VA, lo ? 60 : cap, dep, 'still'), back: new Batch(gfx, lo || g, pm, L_BACK, VA, lo ? 40 : cap >> 1, null, 'still') }; if (lo) this.sets_[k].far = new Batch(gfx, lo, pm, L_WORLD, VA, cap, null, 'still'); this.sets_[k].near.less(lo || spare(g, /tembok/.test(k) ? .3 : 0), 36); }
    for (const k of GREEN) { const sm = SMALL.has(k), { hi, lo } = PLANTS[k](); this.sets_[k] = { plant: true, near: new Batch(gfx, hi, fm, L_WORLD, ['iT'], sm ? 520 : 260, sm ? null : fd, 'still'), back: new Batch(gfx, lo, fm, L_BACK, ['iT'], 200, null, 'still') }; if (!sm) { this.sets_[k].far = new Batch(gfx, lo, fm, L_WORLD, ['iT'], 1000, null, 'still'); this.sets_[k].near.less(lo, 50); } }
  }
}
