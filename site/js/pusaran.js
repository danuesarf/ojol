// The first of the big ones: the trident lands, the water it was made of coils round whoever stands there, climbs into a column three houses high, stands, bursts, and comes down as rain.
// The water itself is in alir.js; here is everything round it, and when.
import { T, U, V3, FRAG_LIB, clamp, smooth } from './gfx.js';
import { Alir, bacaAlir, AIR, WARNA, riakAir } from './alir.js';
import { PRE, VAR, JAUH } from './sihir.js';
import { cetak } from './senjata.js';

const ASET = new URL('../assets/', import.meta.url).href, BIRU = [.30, .72, 1], AIR_ = [[.92, .98, 1], [.42, .72, .80]]; const N_ = {}; export const ambilAir = n => N_[n] ??= bacaAlir(ASET + `air_${n}.bin`).catch(e => { delete N_[n]; throw e; });
export const PECAH = 2.72, KAKI = 2.55, TINGGI = 8.3; // when it bursts, how wide it stands, how high
export class Pusaran {
  constructor(K, D) { this.K = K; this.air = new Alir(K.g, D, { urut: 58 }); this.t = -1; this.O = { x: 0, y: 0, z: 0, yaw: 0 }; }
  get meshes() { return this.air.meshes; }
  get jalan() { return this.t >= 0; }
  mulai(x, y, z, yaw = 0) { this.O = { x, y, z, yaw }; this.t = 0; this.lalu = -1; }
  tick(dt) {
    if (this.t < 0) return; dt *= this.laju || 1; const { x, y, z, yaw } = this.O, { tabur: T, cincin: C, layar: L } = this.K, a = this.lalu, t = this.t; this.lalu = t; this.t += dt; const kini = q => a < q && t >= q;
    this.air.taruh(t, x, y, z, yaw, 1, t > PECAH + .12 ? Math.max(0, 1 - (t - PECAH - .12) / .62) : 1, Math.max(L.kini, .72));
    if (kini(0)) { L.kilas(x, y + 1.1, z, 4.2, BIRU, 2.6, .34); T.mulai('sinar', x, y + 1.1, z, { n: .3, v: [9, 26], up: [-4, 9], g: 0, seret: 5, sz: [.008, .022], ulur: .045, umur: .26, warna: [[.9, .97, 1], [.3, .75, 1]] }); T.mulai('tetes', x, y, z, { r: [.1, .7], h: [.5, 1.5], v: [3, 13], up: [1, 8], sz: [.014, .05], ulur: .014, umur: 1.0, seret: .9, lantai: y }); C.mulai(0, x, y, z, { r: [.3, 6.2], lebar: 1.7, tinggi: .34, umur: .55, warna: AIR_, a: .9 }); C.mulai(2, x, y, z, { r: [0, 7.5], umur: 11, terang: 1.1, a: .8, warna: [[0, 0, 0], [.035, .045, .05]] }); this.K.guncang?.(.75); }
    if (kini(.5)) { T.mulai('tetes', x, y, z, { r: [2.1, 2.8], h: [0, .3], v: [.8, 4.4], up: [2.2, 7.5], pusar: 3.2, sz: [.014, .05], ulur: .014, umur: 1.0, jeda: .55, terus: PECAH - .5, lantai: y }); T.mulai('kabut', x, y, z, { n: .32, r: [1.9, 3.3], h: [.1, .8], v: [.4, 2.0], up: [.2, 1.0], g: 0, seret: 1.2, pusar: 2.4, sz: [.8, 1.8], umur: 1.0, jeda: .9, terus: PECAH - .5, a: .30 }); this.K.guncang?.(.5); }
    if (kini(1.08)) { T.mulai('kabut', x, y, z, { n: .36, r: [2.0, 4.4], h: [TINGGI - .2, TINGGI + 1.0], v: [.5, 1.8], up: [.1, .7], g: 0, seret: .8, pusar: 1.6, sz: [1.1, 2.5], umur: 1.3, jeda: 1.1, terus: PECAH - 1.1, a: .34 }); T.mulai('tetes', x, y, z, { r: [2.6, 4.4], h: [TINGGI - .3, TINGGI + .6], v: [1.2, 5.5], up: [-1, 3], pusar: 2.6, sz: [.016, .055], ulur: .016, umur: 1.7, jeda: .8, terus: PECAH - 1.1, lantai: y }); }
    if (kini(PECAH)) { L.kilas(x, y + 3.6, z, 9, BIRU, 1.0, .30, 0); for (const h of [[0, 3], [2.5, 6], [5.5, 9]]) T.mulai('tetes', x, y, z, { r: [2.0, 3.0], h, v: [5, 16], up: [-1, 6.5], sz: [.018, .075], ulur: .013, umur: 1.7, seret: .7, lantai: y }); C.mulai(0, x, y, z, { r: [2.4, 10.5], lebar: 2.6, tinggi: .95, umur: .85, warna: AIR_, a: .95 }); T.mulai('kabut', x, y, z, { n: .55, r: [2.2, 3.4], h: [.2, 5], v: [5, 12], up: [0, 1.4], g: 0, seret: 3.4, sz: [1.2, 3.0], umur: 1.3, a: .36 }); this.K.guncang?.(1); }
    if (kini(PECAH + .3)) { T.mulai('tetes', x, y, z, { r: [0, 9], h: [6, 11], v: [0, 1.5], up: [-3, 0], sz: [.010, .026], ulur: .030, umur: 1.7, jeda: .9, lantai: y }); C.mulai(3, x, y, z, { r: [0, 9.5], umur: 2.4, warna: [[.75, .88, .94], [1, 1, 1]], a: .5 }); }
    if (t > PECAH + 1.4) { this.t = -1; this.air.habis(); }
  }
  habis() { this.t = -1; this.air.habis(); }
}

// ---- the trident while it is still water: it grows out of his fist both ways, thick and round at first, and then it has its edges. The same thing once more in flight, with what it tears along behind it
const airU = o => { const w = WARNA.air; return { ...U, uB: { value: new T.Matrix4() }, uT: { value: new T.Vector4(0, 0, 0, 1) }, uQ: { value: new T.Vector4(0, o.riak ?? 2.6, .74, 0) }, tAir: { value: riakAir() }, uDalam: { value: V3(...w[0]) }, uDangkal: { value: V3(...w[1]) }, uBuih: { value: V3(...w[2]) } }; };
const FTRI = FRAG_LIB + `varying vec3 vN,vL; varying vec2 vF; uniform vec4 uT; ${AIR}
  void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(!gl_FrontFacing) N=-N; vec4 s=bawa(vec2(atan(vL.z,vL.x)*.10,vL.y),vec2(.4,-3.2)); vec2 e=s.xy*2.-1.; vec3 t=normalize(cross(N,vec3(0.,1.,.01))); N=normalize(N-(t*e.x+cross(N,t)*e.y)*.55); vec4 c=warnaAir(N,V,s,vF.x,vF.y); ${'${GLOW}'} c.a=clamp(c.a+.12,0.,1.)*uT.w*vF.y; c.a*=smoothstep(0.,.35,uT.w*1.4-.4+s.b*.5); if(c.a<.01) discard; gl_FragColor=vec4(c.rgb*c.a,c.a); }`;
export class TriAir {
  constructor(gfx) {
    this.u = airU({}); const g = cetak('trisula'), VT = `uniform mat4 uB; uniform vec4 uT; ${VAR} varying vec3 vN,vL; varying vec2 vF; void main(){ vec3 p=position,n=normal; float a=p.y>0.?p.y/1.42:-p.y/1.06,g=uT.x*1.12,k=smoothstep(g,g-.16,a),b=uT.y,w=sin(p.y*27.-uT.z*13.)*.5+sin(p.y*61.+uT.z*21.+n.x*3.)*.3; p.y=clamp(p.y,-g*1.06,g*1.42); vec2 q=p.xz; p.xz=q*mix(.25,1.,k)+n.xz*((.012+.010*w)*b+.0035*w+.004)*k; p.y+=n.y*.010*b*k; vL=p; vN=normalize(mat3(uB)*n); vF=vec2(.10+.35*b*max(w,0.),smoothstep(.0,.25,k)); vec4 h=uB*vec4(p,1.); vW=h.xyz; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*h; }`;
    this.m = new T.Mesh(g, new T.ShaderMaterial({ name: 'triAir', ...PRE, depthWrite: true, side: T.FrontSide, uniforms: this.u, vertexShader: VT, fragmentShader: FTRI.replace('${GLOW}', 'c.rgb+=uDangkal*(.10+.35*pow(1.-max(dot(N,V),0.),2.))*(.4+uAmbU.g*1.1);') })); this.m.renderOrder = 59; this.m.frustumCulled = false; this.m.visible = false; gfx.scene.add(this.m);
    // what it tears along: strands of water round the shaft, thinning out behind
    const M = 34, E = 14, P = [], X = []; for (let j = 0; j <= M; j++) for (let e = 0; e <= E; e++) P.push(j / M, e / E, 0); for (let j = 0; j < M; j++) for (let e = 0; e < E; e++) { const b = j * (E + 1) + e, c = b + E + 1; X.push(b, c, b + 1, c, c + 1, b + 1); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setIndex(X); ge.boundingSphere = JAUH; this.ue = airU({ riak: 1.4 }); this.ue.uP = { value: new T.Vector4(3.4, 0, 0, 0) };
    this.e = new T.Mesh(ge, new T.ShaderMaterial({ name: 'ekorAir', ...PRE, uniforms: this.ue, vertexShader: `uniform mat4 uB; uniform vec4 uT,uP; ${VAR} varying vec3 vN,vL; varying vec2 vF; void main(){ float v=position.x,a=position.y*6.28318,T_=uT.z,s=sin(a*3.+v*9.-T_*17.)*.5+sin(a*5.-v*17.+T_*23.)*.3+sin(a*2.+v*31.-T_*31.)*.25,r=(.035+.21*sin(3.1416*min(1.,v*1.9+.06))*(1.-v)*(1.-v))*(1.+.95*s)+.01; vec3 p=vec3(cos(a+v*2.4)*r,1.30-v*uP.x+.25*s*v,sin(a+v*2.4)*r); vL=p; vN=normalize(mat3(uB)*normalize(vec3(cos(a+v*2.4),.25,sin(a+v*2.4)))); vF=vec2(.25+.55*v+.3*s,smoothstep(1.,.55,v+.35*max(-s,0.))*smoothstep(0.,.06,v)); vec4 h=uB*vec4(p,1.); vW=h.xyz; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*h; }`, fragmentShader: FTRI.replace('${GLOW}', 'c.rgb+=uDangkal*.30*(.4+uAmbU.g*1.1); c.a*=smoothstep(.10,.55,s.b*.7+s.a*.5+vF.y*.35);') })); this.e.renderOrder = 60; this.e.frustumCulled = false; this.e.visible = false; gfx.scene.add(this.e); this.X = V3(); this.Y = V3(); this.Z = V3();
  }
  get meshes() { return [this.m, this.e]; }
  // C: the middle of the grip, D: where it points (both in the scene), besar, tumbuh 0..1, gembung: how much still water, ekor: how long a tail
  taruh(C, D, t, besar = 1, tumbuh = 1, gembung = 0, kabur = 1, ekor = 0) { const { X, Y, Z } = this; Y.copy(D).normalize(); X.set(-Y.z, 0, Y.x); if (X.lengthSq() < 1e-3) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); this.u.uB.value.makeBasis(X.multiplyScalar(besar), Y.clone().multiplyScalar(besar), Z.multiplyScalar(besar)).setPosition(C.x, C.y, C.z); this.u.uT.value.set(tumbuh, gembung, t, kabur); this.u.uQ.value.x = t; this.m.visible = kabur > .01 && tumbuh > .01; this.e.visible = ekor > .02; if (this.e.visible) { this.ue.uB.value.copy(this.u.uB.value); this.ue.uT.value.set(1, 0, t, Math.min(1, ekor * 2)); this.ue.uP.value.x = .6 + 3.2 * ekor; this.ue.uQ.value.x = t; } }
  habis() { this.m.visible = this.e.visible = false; }
}
// small water, several at a time: the wings of a hit that lands, the crown where he leaps off or comes down
export class Ciprat {
  constructor(gfx, D, n = 2, o = {}) { this.L = Array.from({ length: n }, () => ({ a: new Alir(gfx, D, { lilit: 0, riak: 1.5, ...o }), t: 9, O: null })); this.i = 0; }
  get meshes() { return this.L.flatMap(q => q.a.meshes); }
  // vx, vz: it goes along while it plays; laju: how fast it plays
  mulai(x, y, z, yaw = 0, besar = 1, o = {}) { const q = this.L.find(q => q.t > q.a.D.akhir) || this.L[this.i = (this.i + 1) % this.L.length]; q.t = o.dari || 0; q.O = { x, y, z, yaw, besar, laju: 1, vx: 0, vz: 0, ...o }; return q; }
  tick(dt, gelap = 0) { for (const q of this.L) { gelap = q.O?.gelap ?? gelap; if (!q.O || q.t > q.a.D.akhir + .05) { if (q.O) { q.a.habis(); q.O = null; } continue; } const o = q.O, e = q.a.D.akhir; q.a.taruh(q.t, o.x, o.y, o.z, o.yaw, o.besar, clamp((e - q.t) / (e * .35), 0, 1) * (o.kabur ?? 1), gelap); q.t += dt * o.laju; o.x += o.vx * dt; o.z += o.vz * dt; } }
  habis() { for (const q of this.L) { q.O = null; q.t = 9; q.a.habis(); } }
}
void clamp; void smooth;
