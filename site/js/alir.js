// Water that was worked out beforehand, drop by drop (tools/alir), and plays back here. Every moment is a closed skin of its own; between two moments each corner simply keeps going the way it was
// going, so it runs smoothly at any speed, in slow motion too. Nothing is written to the chip while it plays: all moments lie there from the start and only the piece that is shown changes.
import { T, U, V3, FRAG_LIB } from './gfx.js';

const JAUH = new T.Sphere(V3(), 1e4), buka = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), nafas = () => new Promise(r => setTimeout(r, 0));

// ---- reading
export async function bacaAlir(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); const d = await buka(await r.arrayBuffer()), v = new DataView(d.buffer); if (v.getUint32(0, true) !== 0x31524C41) throw new Error('not water: ' + url);
  const nf = v.getUint16(4, true), q = v.getFloat32(8, true), vq = v.getFloat32(12, true), F = []; let o = 16, nv = 0, ni = 0; for (let i = 0; i < nf; i++, o += 12) { const f = { t: v.getFloat32(o, true), v0: nv, nv: v.getUint32(o + 4, true), i0: ni, ni: v.getUint32(o + 8, true) }; nv += f.nv; ni += f.ni; F.push(f); }
  const lapis = n => { const a = d.subarray(o, o + n), b = d.subarray(o + n, o + 2 * n); o += 2 * n; return [a, b]; }, zz = x => (x >>> 1) ^ -(x & 1), P = new Int16Array(nv * 4), A = new Int8Array(nv * 8), X = new Uint16Array(ni);
  const urai = async (n, taruh) => { const [a, b] = lapis(n); for (const f of F) { let s = 0; for (let i = f.v0, e = f.v0 + f.nv; i < e; i++) { s += zz(a[i] | b[i] << 8); taruh(i, s); } } await nafas(); };
  for (let c = 0; c < 3; c++) await urai(nv, (i, s) => { P[i * 4 + c] = s; }); for (let c = 0; c < 2; c++) await urai(nv, (i, s) => { A[i * 8 + c] = s; }); for (let c = 0; c < 3; c++) await urai(nv, (i, s) => { A[i * 8 + 4 + c] = s; });
  for (let i = 0; i < nv; i++) { const b = d[o + i]; A[i * 8 + 2] = b & 15; A[i * 8 + 3] = b >> 4; } o += nv; await nafas();
  { const [a, b] = lapis(ni); for (const f of F) { let top = 0; for (let i = f.i0, e = f.i0 + f.ni; i < e; i++) { const c = a[i] | b[i] << 8; X[i] = top - c; if (!c) top++; } } }
  const ip = new T.InterleavedBuffer(P, 4), ia = new T.InterleavedBuffer(A, 8), ix = new T.BufferAttribute(X, 1);
  for (const f of F) { const g = f.g = new T.BufferGeometry(); g.setAttribute('position', new T.InterleavedBufferAttribute(ip, 3, f.v0 * 4)); g.setAttribute('aN', new T.InterleavedBufferAttribute(ia, 4, f.v0 * 8)); g.setAttribute('aV', new T.InterleavedBufferAttribute(ia, 3, f.v0 * 8 + 4)); g.setIndex(ix); g.setDrawRange(f.i0, f.ni); g.boundingSphere = JAUH; }
  return { F, q, vq, akhir: F[nf - 1].t, beat: (F[nf - 1].t - F[0].t) / Math.max(nf - 1, 1) };
}

// ---- ripples and foam, painted once: slope left-right, slope up-down, bubbles, streaks
let kain = null;
export function riakAir() {
  if (kain) return kain; const N = 256, D = new Uint8Array(N * N * 4), G = new Map(), kisi = (f, s) => { const k = f + '_' + s; if (!G.has(k)) { let q = s * 7919 + f * 104729 + 1; const a = new Float32Array(f * f); for (let i = 0; i < f * f; i++) { q = (q * 16807) % 2147483647; a[i] = q / 2147483647 * 2 - 1; } G.set(k, a); } return G.get(k); };
  const no = (x, y, f, s) => { const a = kisi(f, s); x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (p, q) => a[((p % f) + f) % f + (((q % f) + f) % f) * f]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const H = new Float32Array(N * N), B = new Float32Array(N * N), S = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, w = no(x, y, 5, 1) * .055, w2 = no(x, y, 5, 2) * .055; const r = (f, s) => { const n = 1 - Math.abs(no(x + w + y * 0, y + w2, f, s)); return n * n; }; H[j * N + i] = r(6, 3) * .50 + r(11, 4) * .30 + r(21, 5) * .16 + r(40, 6) * .07; S[j * N + i] = r(9, 8) * .6 + r(19, 9) * .4; }
  // bubbles: how far to the nearest and the next middle, three sizes
  for (const [f, s, k] of [[13, 21, .42], [27, 22, .34], [55, 23, .24]]) { const a = kisi(f, s), b = kisi(f, s + 40); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N * f, y = j / N * f, ci = Math.floor(x), cj = Math.floor(y); let d1 = 9, d2 = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const m = ((ci + p + f) % f) + ((cj + q + f) % f) * f, dx = ci + p + .5 + a[m] * .42 - x, dy = cj + q + .5 + b[m] * .42 - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } B[j * N + i] += (1 - Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 1.25)) * k; } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, h = (p, q) => H[((q + N) % N) * N + (p + N) % N] + B[((q + N) % N) * N + (p + N) % N] * .05, dx = (h(i + 1, j) - h(i - 1, j)) * 11, dy = (h(i, j + 1) - h(i, j - 1)) * 11; D[o] = Math.max(0, Math.min(255, 128 + dx * 127)); D[o + 1] = Math.max(0, Math.min(255, 128 + dy * 127)); D[o + 2] = Math.max(0, Math.min(255, B[j * N + i] * 255)); D[o + 3] = Math.max(0, Math.min(255, S[j * N + i] * 255)); }
  kain = new T.DataTexture(D, N, N, T.RGBAFormat); kain.wrapS = kain.wrapT = T.RepeatWrapping; kain.minFilter = T.LinearMipmapLinearFilter; kain.magFilter = T.LinearFilter; kain.generateMipmaps = true; kain.anisotropy = 2; kain.needsUpdate = true; return kain;
}

const VAR = 'varying vec3 vW; varying vec3 vS0,vS1; varying vec3 vN,vL,vU; varying vec2 vF;';
const VERT = `attribute vec4 aN; attribute vec3 aV; uniform vec4 uO,uM; uniform mat3 uA; uniform float uKab; ${VAR}
  void main(){ vec3 p=position*uM.x+aV*(uM.y*uM.z); vec2 e=aN.xy/31.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); n=normalize(n); p-=n*(1.-uKab)*.09; vN=uA*n; vL=p; vU=aV*uM.y; vF=aN.zw/15.; vec3 w=uO.xyz+uA*p*uO.w; vW=w; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
// what lights it is a lamp of its own over the eye's shoulder and one behind it, so that it reads against a dark street as well as at noon
export const AIR = `uniform sampler2D tAir; uniform vec3 uDalam,uDangkal,uBuih; uniform vec4 uQ; // turn of the ripples, their size, how solid, dark round about
  vec4 bawa(vec2 uv,vec2 v){ const float T_=.36; float a=uQ.x/T_,p0=fract(a),p1=fract(a+.5); vec4 a0=texture2D(tAir,(uv-v*(p0-.5)*T_)*uQ.y+floor(a)*vec2(.37,.71),.6),a1=texture2D(tAir,(uv-v*(p1-.5)*T_)*uQ.y+floor(a+.5)*vec2(.53,.19)+.5,.6); return mix(a0,a1,abs(1.-2.*p0)); }
  vec4 warnaAir(vec3 N,vec3 V,vec4 s,float buih,float tebal){
    float nv=max(dot(N,V),0.),fr=pow(1.-nv,3.2),ku=.30+uAmbU.g*.95; vec3 K=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*-.55+vec3(0.,.95,0.)+V*.55),B=normalize(vec3(0.,.55,0.)-V*.8),R=reflect(-V,N);
    float d=max(dot(N,K),0.),sp=pow(max(dot(normalize(K+V),N),0.),90.),sb=pow(max(dot(R,B),0.),14.),ss=max(dot(uSunDir,normalize(uSunDir+V)),0.); float sun=pow(max(dot(N,normalize(uSunDir+V)),0.),220.);
    vec3 langit=mix(uDangkal*.35,vec3(.62,.82,.90),smoothstep(-.30,.80,R.y))*ku; langit=mix(langit,envRefl(R,.08),.35*(1.-uQ.w));
    float jalan=clamp(tebal*(.45+.55*nv)-.42*s.a*s.a+.12,0.,1.); vec3 isi=mix(uDangkal,uDalam,smoothstep(.05,.95,jalan))*(.62+.80*d)*ku+uDangkal*(.18+.5*(1.-tebal))*pow(max(dot(-V,B),0.),2.)*ku;
    vec3 c=isi*(1.-fr*.7)+langit*(.07+.80*fr)+vec3(.92,.98,1.)*(sp*1.7+sb*.38)*ku+uSunCol*sun*2.2*(1.-uQ.w);
    // in a dark street it is lit from inside: most where one looks straight into it and where it is thin
    vec3 nyala_=mix(vec3(.010,.17,.27),vec3(.16,.74,.82),smoothstep(.10,1.,(1.-tebal)*.75+nv*nv*.42-s.a*.38+.06))*(.22+.78*nv)*(.40+uAmbU.g*1.1)*uQ.w; c+=nyala_;
    float al=mix(uQ.z,.97,clamp(fr*.8+tebal*.40+sp,0.,1.));
    float po=s.b*.80+s.a*.34,m=smoothstep(1.06-buih*1.12,1.52-buih*1.16,po); vec3 put=mix(uDangkal*1.05,uBuih,smoothstep(.10,.62,s.b*1.1+d*.30))*(.20+.56*d+.20*max(N.y,0.)+.40*s.b)*ku*1.16+lampLight(N)*.30*uBuih+nyala_*.55; c=mix(c,put,m*.95); al=mix(al,.97*smoothstep(.10,.42,s.b+tebal*1.5+(1.-buih)),m); return vec4(c,al); }`;
const FRAG = FRAG_LIB + `varying vec3 vN,vL,vU; varying vec2 vF; uniform vec4 uO,uM; uniform mat3 uA; ${AIR}
  void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN),q=vL; if(!gl_FrontFacing) N=-N;
    float r=max(length(q.xz),.25),a0=atan(q.z,q.x),a1=atan(-q.z,-q.x)+3.14159265,th=fwidth(a0)<fwidth(a1)+1e-3?a0:a1; vec3 nl=N*uA,er=vec3(cos(a0),0.,sin(a0)),et=vec3(-er.z,0.,er.x); float dat=smoothstep(.62,.86,abs(nl.y)); vec4 s=vec4(.5,.5,0.,0.); vec3 g=vec3(0.);
    if(dat<.99){ vec2 e; if(r<uM.w*1.7){ s=bawa(vec2(th*uM.w,q.y),vec2(dot(vU,et)*uM.w/r,vU.y)); e=s.xy*2.-1.; g=et*e.x; } else { bool dx=abs(nl.x)>abs(nl.z); s=bawa(dx?q.zy:q.xy,dx?vU.zy:vU.xy); e=s.xy*2.-1.; g=dx?vec3(0.,0.,e.x):vec3(e.x,0.,0.); } g.y=e.y; }
    if(dat>.01){ vec4 s2=bawa(q.xz,vU.xz); vec2 e=s2.xy*2.-1.; g=mix(g,vec3(e.x,0.,e.y),dat); s=mix(s,s2,dat); }
    float buih=clamp((vF.x*1.15-.12)*mix(.50,1.,smoothstep(.1,2.4,q.y))+smoothstep(.55,.95,s.a)*.14,0.,1.); nl=normalize(nl-g*(.55+.5*buih)); N=normalize(uA*nl); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02);
    vec4 c=warnaAir(N,V,s,buih,vF.y);
    #ifdef BELAKANG
      c.rgb*=.50; c.a=min(1.,c.a+.1);
    #endif
    c.a*=smoothstep(0.,.30,KABUR*1.35-1.05+s.b*.62+s.a*.43); if(c.a<.01) discard; gl_FragColor=vec4(c.rgb*c.a,c.a); }`.replace('KABUR', 'uKab'), FRAGK = FRAG.replace('uniform vec4 uO,uM;', 'uniform vec4 uO,uM; uniform float uKab;');
const over = { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
export const WARNA = { air: [[.018, .115, .160], [.170, .560, .620], [.86, .94, .97]] };

// ---- one body of water in the street
export class Alir {
  constructor(gfx, D, o = {}) {
    const w = WARNA[o.warna || 'air']; this.D = D; this.ur = o.urut ?? 58; this.u = { ...U, uO: { value: new T.Vector4(0, 0, 0, 1) }, uM: { value: new T.Vector4(D.q, D.vq, 0, o.lilit ?? 2.292) }, uA: { value: new T.Matrix3() }, uQ: { value: new T.Vector4(0, o.riak ?? .625, .66, 0) }, uKab: { value: 1 }, tAir: { value: riakAir() }, uDalam: { value: V3(...w[0]) }, uDangkal: { value: V3(...w[1]) }, uBuih: { value: V3(...w[2]) } };
    const buat = (nama, x, f, r) => { const m = new T.Mesh(D.F[0].g, new T.ShaderMaterial({ name: nama, uniforms: this.u, vertexShader: VERT, fragmentShader: f, ...x })); m.frustumCulled = false; m.renderOrder = this.ur + r; m.visible = false; gfx.scene.add(m); return m; };
    // the far side first; then the near side is laid down without colour, so that of all its folds only the nearest is painted
    this.L = [buat('airB', { ...over, side: T.BackSide, depthWrite: false, defines: { BELAKANG: 1 } }, FRAGK, 0), buat('airD', { transparent: true, colorWrite: false, depthWrite: true, side: T.FrontSide }, 'void main(){ gl_FragColor=vec4(0.); }', .1), buat('airM', { ...over, side: T.FrontSide, depthWrite: false }, FRAGK, .2)]; this.t = -1;
  }
  get meshes() { return this.L; }
  get hidup() { return this.L[0].visible; }
  // t: seconds into the clip; where; yaw as headings go (0 = north, its own forward is +z); size
  taruh(t, x, y, z, yaw = 0, besar = 1, kabur = 1, gelap = 0) {
    const D = this.D, F = D.F, on = t >= F[0].t - D.beat * .5 && t <= D.akhir + D.beat * .5 && kabur > .01; for (const m of this.L) m.visible = on; if (!on) return false; if (kabur < .999) this.L[1].visible = false; /* what thins out must not hide what is behind it */ let i = 0; if (this.i_ != null && F[this.i_].t <= t) i = this.i_; while (i < F.length - 1 && (F[i].t + F[i + 1].t) * .5 <= t) i++; this.i_ = i; const g = F[i].g; for (const m of this.L) m.geometry = g;
    const c = Math.cos(yaw), s = Math.sin(yaw); this.u.uA.value.set(-c, 0, s, 0, 1, 0, -s, 0, -c); this.u.uO.value.set(x, y, z, besar); this.u.uM.value.z = t - F[i].t; this.u.uQ.value.x = t; this.u.uQ.value.w = gelap; this.u.uKab.value = kabur; return true;
  }
  habis() { for (const m of this.L) m.visible = false; this.i_ = null; }
}
