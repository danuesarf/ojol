// What is left of a champion: the stone his weapon was made around. All he had of it runs together above him, hangs there and turns, and then it goes to the one who won, into his raised fist.
import { T, V3, clamp, lerp, smooth } from './gfx.js';
import { JN as J } from './sosok.js';
import { PRE, VAR, KUAT, URUT, JAUH, jala } from './sihir.js';

// for each element: the dark of the stone, what moves in it, the light it gives, what it is made out of
const ISI = { air: { dalam: [.010, .075, .13], terang: [.30, .78, 1], lampu: [.34, .74, 1], sebar: 'tetes', warna: null, nyala: [.30, .72, 1] },
  surya: { dalam: [.24, .045, .006], terang: [1, .56, .14], lampu: [1, .60, .24], sebar: 'bara', warna: [[1, .74, .30], [1, .20, .03]], nyala: [1, .62, .22], snd: 'api' } };
const KUMPUL = .95, GANTUNG = 1.95, TERBANG = .50, TINGGI = 1.30, P1 = V3(), P2 = V3(), bola = () => { const N = 22, M = 40, p = [], x = [], g = new T.BufferGeometry(); for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N * Math.PI, b = j / M * Math.PI * 2; p.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; x.push(a, a + 1, b, a + 1, b + 1, b); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(x); g.boundingSphere = JAUH; return g; }, quad = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = JAUH; return g; };
export class Mustika {
  constructor(G) {
    this.G = G; this.t = -1; const g = G.K.g, u = this.u = { uP: { value: new T.Vector4(0, 0, 0, .08) }, uT: { value: new T.Vector4() }, uD: { value: V3() }, uC1: { value: V3() } }, b = bola();
    // polished, and something turning inside it that is deeper than the stone is thick
    this.batu = jala(g, 'mustika', b, u, `uniform vec4 uP,uT; ${VAR} varying vec3 vN,vL; void main(){ vec3 n=normalize(position); float w=1.+.05*uT.y*sin(n.y*9.+uT.x*17.)*sin(n.x*7.-uT.x*13.); vec3 p=n*vec3(1.,1.13,1.)*w; float c=cos(uT.x*1.1),s=sin(uT.x*1.1); vL=p; p.xz=mat2(c,-s,s,c)*p.xz; vN=normalize(n); vN.xz=mat2(c,-s,s,c)*vN.xz; vW=uP.xyz+p*uP.w; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      `uniform vec4 uP,uT; uniform vec3 uD,uC1; varying vec3 vN,vL; void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float nv=max(dot(N,V),0.); ${KUAT} float c=cos(uT.x*1.1),s=sin(uT.x*1.1); vec3 R=refract(-V,N,.62); R.xz=mat2(c,s,-s,c)*R.xz; float a=0.,k=1.; for(int i=0;i<3;i++){ vec3 q=vL+R*(.35+.42*float(i)); vec2 g=vec2(atan(q.z,q.x)*.36+q.y*.55+uT.x*.13,q.y*.62-uT.x*.09+float(i)*.37); float n=texture2D(tNoi,g*.17).r,m=texture2D(tNoi,g*.36+n*.30).r; a+=k*smoothstep(.10,.0,abs(n*.62+m*.38-.5)); k*=.58; }
      float f=pow(1.-nv,3.); vec3 L=normalize(vec3(-.45,.82,.35)),H=normalize(L+V); vec3 col=uD*(.5+.9*nv)*kuat*.8+uC1*(a*a*.26+a*.10+.10*nv*nv)*kuat*(.35+.65*nv)+uC1*f*.70*kuat+vec3(1.)*(pow(max(dot(N,H),0.),260.)*3.2+pow(max(dot(N,H),0.),30.)*.10)*kuat+envRefl(reflect(-V,N),.06)*(.05+.6*f); col=mix(col,vec3(1.)*kuat*1.6,uT.z); gl_FragColor=vec4(col,1.); }`, URUT + 1, { transparent: false, depthWrite: true, side: T.FrontSide });
    // the air round it: a soft ball of light, and thin rays that go round slowly
    this.halo = jala(g, 'haloMustika', quad(), u, `uniform vec4 uP,uT; ${VAR} varying vec2 vE; void main(){ vec3 z=normalize(uP.xyz-cameraPosition),x=normalize(cross(z,vec3(0.,1.,0.))),y=cross(x,z); vE=position.xy; vW=uP.xyz+z*uP.w*.6+(x*position.x+y*position.y)*uP.w*6.4; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      `uniform vec4 uT; uniform vec3 uC1; varying vec2 vE; void main(){ float r=length(vE); if(r>1.) discard; ${KUAT} float a=atan(vE.y,vE.x),n=.5+.5*sin(a*5.+uT.x*.6)*sin(a*3.-uT.x*.43+1.7),s=pow(n,3.)*smoothstep(1.,.10,r)*.10,g=pow(max(1.-r,0.),4.)*.42+s; g=max(0.,g*uT.w-.012); if(g<.004) discard; vec3 c=mix(uC1,vec3(1.),smoothstep(.30,.0,r)*.5);
        #ifdef SAFE
          gl_FragColor=vec4(c*g*kuat*2.1,min(g*1.9,1.));
        #else
          gl_FragColor=vec4(c*g*kuat*1.15,g*.38);
        #endif
      }`, 63, { ...PRE });
  }
  get meshes() { return [this.batu, this.halo]; }
  // m: whose it was, unsur, usai(): it is his
  mulai(m, unsur, usai) {
    const G = this.G, I = this.I = ISI[unsur]; this.m = m; this.unsur = unsur; this.usai = usai; this.t = 0; this.x = m.p.x; this.z = m.p.z; this.u.uD.value.set(...I.dalam); this.u.uC1.value.set(...I.terang); this.kini = 0; const A = G.aku, th = Math.atan2(m.p.x - A.x, -(m.p.z - A.z)); this.th = th;
    // he puts away what he holds, and looks
    if (G.tasA?.includes(A.sj)) { G.taruh(A.sj); A.sj = null; } else G.jatuhkan(A, 0, 0, .1); A.siaga(.3); G.pam = null; G.mau = null; G.st = 'bos'; G.stT = 0; G.ronta = 0; G.peranBos = () => { A.wx = A.wz = 0; A.lihatK = .8; A.mau = th; if (A.nama === 'stop' && A.t > 1.15) A.t = 1.15; };
    const c = { x: this.x, y: m.p.y, z: this.z, hd: th }, q = { x: A.x, y: A.y, z: A.z, hd: th }; let i = 0; G.bk_.mulai([{ T: GANTUNG + .17, p: [[.42, -1.55, .92], [.26, -1.02, 1.20]], l: [[.0, 0, .86], [0, 0, 1.30]], f: [47, 40] }, { T: 2.4, lama: 1.5, p: [[-.66, 2.25, 1.16], [-.52, 1.86, 1.30]], l: [[-.16, 0, 1.56], [-.21, 0, 1.80]], f: [50, 45], awal: () => { i = 1; q.x = A.x; q.y = A.y; q.z = A.z; } }], o => Object.assign(o, i ? q : c), { film: 1 });
  }
  // his fist, whichever is up
  kepalan(o) { const A = this.G.aku; A.titik(J.handL, P1); A.titik(J.handR, P2); return o.copy(P1.y > P2.y ? P1 : P2); }
  tick(dt) {
    if (this.t < 0) return; const G = this.G, A = G.aku, I = this.I, K = G.kit, O = G.O, u = this.u, a = this.t, t = this.t = a + dt, ke = q => a < q && t >= q, y0 = G.K.T.soft(this.x, this.z), y = y0 + TINGGI + .035 * Math.sin(t * 2.1); let r = .082, X = this.x, Y = y, Z = this.z, silau = 0, terang = 1;
    if (a === 0) { K.tabur.mulai(I.sebar, X - O.x, y0 + .12 - O.y, Z - O.z, { r: [.25, 1.15], h: [0, .25], v: [-1.25, -.35], up: [1.1, 2.1], pusar: 1.5, g: .2, seret: .55, sz: [.0028, .0095], ulur: .026, umur: .92, jeda: .62, terus: .72, lantai: y0 - O.y, ...(I.warna ? { warna: I.warna } : {}) }); K.cincin.mulai(3, X - O.x, y0 - O.y, Z - O.z, { r: [0, 3.2], umur: 2.2, warna: [I.terang, [1, 1, 1]], a: .5 }); K.layar.redup(.62, 3); G.snd[I.snd || 'air']?.('naik', 0); }
    if (ke(KUMPUL)) { K.layar.kilas(X - O.x, y - O.y, Z - O.z, .62, I.nyala, 1.15, .30); K.tabur.mulai('sinar', X - O.x, y - O.y, Z - O.z, { n: .25, v: [1.2, 3.2], up: [-1.4, 1.8], g: 0, seret: 3.5, sz: [.0025, .006], ulur: .04, umur: .40, warna: [[1, 1, 1], I.terang] }); G.snd[I.snd || 'air']?.('jadi', 0); G.K.buzz?.(18); G.pesan('mustika', this.m); K.tabur.mulai(I.sebar, X - O.x, y - O.y, Z - O.z, { n: .22, r: [.13, .24], h: [-.10, .10], v: [0, .02], up: [-.05, .05], pusar: .55, g: 0, seret: .2, sz: [.0022, .0055], ulur: .03, umur: .8, jeda: .8, terus: GANTUNG - KUMPUL, lantai: -99, a: .8 }); }
    if (ke(GANTUNG - .62)) { A.main('stop', { masuk: [.22, .28], dari: .30, laju: .92 }); }
    const g = smooth(.52, KUMPUL + .10, t); r *= g; silau = Math.max(0, 1 - Math.abs(t - KUMPUL) / .14) * .9; u.uT.value.set(t, 1 - smooth(KUMPUL, KUMPUL + .5, t), silau, .25 + .75 * g);
    if (t > GANTUNG) { const k = clamp((t - GANTUNG) / TERBANG, 0, 1), e = k * k * (1.6 - .6 * k); this.kepalan(P1); if (!this.dari) this.dari = V3(X, Y, Z); X = lerp(this.dari.x, P1.x, e); Y = lerp(this.dari.y, P1.y + .05, e) + .42 * Math.sin(Math.PI * k) * (1 - k * .5); Z = lerp(this.dari.z, P1.z, e); if (ke(GANTUNG + .02)) { G.snd[I.snd || 'air']?.('naik2', 0); K.tabur.mulai(I.sebar, X - O.x, Y - O.y, Z - O.z, { n: .6, r: [0, .04], v: [0, .35], up: [-.3, .3], g: 1.2, seret: 1, sz: [.003, .009], ulur: .02, umur: .55, jeda: TERBANG, lantai: -99, ikut: o => { o.x = this.px; o.y = this.py; o.z = this.pz; } }); }
      if (ke(GANTUNG + TERBANG)) { const yk = G.K.T.soft(A.x, A.z); K.layar.kilas(P1.x - O.x, P1.y - O.y, P1.z - O.z, 1.7, I.nyala, 2.0, .38); K.tabur.mulai('sinar', P1.x - O.x, P1.y - O.y, P1.z - O.z, { n: .4, v: [2, 7], up: [-3, 4], g: 0, seret: 4, sz: [.003, .009], ulur: .045, umur: .36, warna: [[1, 1, 1], I.terang] }); K.tabur.mulai(I.sebar, P1.x - O.x, P1.y - O.y, P1.z - O.z, { r: [0, .06], v: [.5, 3.2], up: [0, 2.8], sz: [.005, .018], umur: .8, lantai: yk - O.y }); K.cincin.mulai(0, A.x - O.x, yk - O.y, A.z - O.z, { r: [.3, 3.4], lebar: 1.0, tinggi: .20, umur: .55, warna: [[.92, .98, 1], I.terang], a: .8 }); G.snd.found?.(); G.K.buzz?.([20, 40, 50]); G.guncang(.35); G.K.kam?.hentak?.(-.05, 4, 0); K.layar.redup(.25, 2); }
      if (k >= 1) { r *= .9; terang = 1; X = P1.x; Y = P1.y + .05; Z = P1.z; const s = 1 - smooth(GANTUNG + TERBANG + .10, GANTUNG + TERBANG + .55, t); r *= s; u.uT.value.w *= s; terang = s; } }
    this.px = X - O.x; this.py = Y - O.y; this.pz = Z - O.z; u.uP.value.set(this.px, this.py, this.pz, Math.max(r, 1e-4)); this.batu.visible = r > .002; this.halo.visible = u.uT.value.w > .01 && t > .5; if (t > .5 && terang > .02) { G.sihirT = 1; G.suluh.nyala(this.px, this.py - .1, this.pz, .25, I.lampu, 1.5 * g * terang + 2.5 * silau, 9); }
    if (t > GANTUNG + TERBANG + 1.0) this.selesai();
  }
  selesai() { if (this.t < 0) return; this.t = -1; this.dari = null; this.batu.visible = this.halo.visible = false; const G = this.G; G.sihirT = 0; G.kit.layar.redup(0, 3); G.bidik?.lepas(); G.peranBos = null; if (G.st === 'bos') { G.st = 'bebas'; G.stT = 0; } if (G.on && !G.aku.sj && G.tasA?.[0]) G.genggam(G.tasA[0]); const f = this.usai; this.usai = null; f?.(); }
  habis() { this.t = -1; this.dari = null; this.usai = null; this.batu.visible = this.halo.visible = false; }
}
