// What his way of fighting looks like: the bright crescent behind the helmet, the star where it lands, what is left of him where he was a moment ago, and the splinters he turns into when he goes after
// it. White, lime and amber, like his jacket. Every one of them is a mesh that never changes and a few numbers; works in safe drawing as well.
import { T, U, V3, FRAG_LIB, RIG } from './gfx.js';
import { NJ, UP } from './sosok.js';

const over = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }, VAR = 'varying vec3 vW; varying vec3 vS0,vS1;', SAMA = 'vW=p; vS0=vec3(0.); vS1=vec3(0.);', BESAR = new T.Sphere(V3(), 1e4);
const KUAT = 'float kuat=1.25+uAmbU.g*3.6;', geo = (at, ix) => { const g = new T.BufferGeometry(); for (const k in at) g.setAttribute(k, new T.BufferAttribute(new Float32Array(at[k][0]), at[k][1])); g.setIndex(ix); g.boundingSphere = BESAR; return g; };
const kartu = (n, f) => { const e = [], s = [], ix = []; for (let i = 0; i < n; i++) { const a = f(i); for (let k = 0; k < 4; k++) { e.push(k & 1 ? 1 : -1, k >> 1 ? 1 : -1, a[4]); s.push(a[0], a[1], a[2], a[3]); } ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); } return geo({ position: [e, 3], aS: [s, 4] }, ix); };
const dadu = q => () => (q = (q * 16807) % 2147483647) / 2147483647;
const jala = (g, name, u, v, f, order) => { const m = new T.Mesh(g, new T.ShaderMaterial({ name, ...over, uniforms: { ...U, ...u }, vertexShader: v, fragmentShader: FRAG_LIB + f })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; return m; };

// ---- the crescent: the band between the fist and a little beyond the helmet, over the last tenth of a second or so. White hot where the helmet is, amber where it came from
const N = 14;
export class Sabit {
  constructor(gfx, most = 3) {
    const M = 44, E = 3, p = [], ix = []; for (let j = 0; j <= M; j++) for (let e = 0; e <= E; e++) p.push(j / M, e / E, 0); for (let j = 0; j < M; j++) for (let e = 0; e < E; e++) { const b = j * (E + 1) + e, c = b + E + 1; ix.push(b, b + 1, c + 1, b, c + 1, c); } const g = geo({ position: [p, 3] }, ix); this.L = [];
    for (let i = 0; i < most; i++) {
      const A = Array.from({ length: N }, () => new T.Vector4()), B = Array.from({ length: N }, () => new T.Vector4()), u = { uA: { value: A }, uB: { value: B }, uK: { value: new T.Vector4(0, 0, 0, 0) } }, m = jala(g, 'sabit', u, `uniform vec4 uA[${N}],uB[${N}],uK; ${VAR} varying vec3 vE;
        vec3 cr(vec3 a,vec3 b,vec3 c,vec3 d,float f){ return .5*((2.*b)+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f); }
        void main(){ float s=position.x,u=clamp(s,0.,.9999)*${(N - 1).toFixed(1)}; int i=int(u),h=i>0?i-1:0,k=i+1,l=i<${N - 2}?i+2:i+1; float f=u-float(i); vec3 a=cr(uA[h].xyz,uA[i].xyz,uA[k].xyz,uA[l].xyz,f),b=cr(uB[h].xyz,uB[i].xyz,uB[k].xyz,uB[l].xyz,f); vec3 p=mix(a,b,position.y); vE=vec3(s,position.y,distance(uB[0].xyz,uB[${N - 1}].xyz)); ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        `uniform vec4 uK; varying vec3 vE;
        void main(){ float s=vE.x,e=vE.y,k=uK.x; if(k<.01) discard; ${KUAT} float in_=mix(.10,.97,pow(s,.62)),a=smoothstep(in_,in_+.16+.20*(1.-s),e)*smoothstep(1.,.93,e)*pow(1.-s,.36)*smoothstep(.25,.9,vE.z);
          float g=hash(vec2(floor(e*26.+uK.y*7.),uK.y)),g2=hash(vec2(floor(e*61.),uK.y+3.)); a*=1.-.55*step(.62,g)*smoothstep(.10,.55,s)-.35*step(.70,g2)*smoothstep(.02,.40,s); float rim=smoothstep(.70,.93,e);
          vec3 kep=vec3(1.),teng=uK.z>.5?vec3(1.,.30,.10):vec3(.50,1.,.16),ekor=uK.z>.5?vec3(.75,.03,.02):vec3(1.,.55,.05),c=mix(kep,teng,smoothstep(.01,.14,s)); c=mix(c,ekor,smoothstep(.26,.70,s)); c=mix(c,vec3(1.),rim*(1.-s)*(1.-s)*.60); a*=k*(.55+.45*rim); if(a<.006) discard;
          #ifdef SAFE
            gl_FragColor=vec4(c*a*kuat*.85,a*.92);
          #else
            gl_FragColor=vec4(c*a*kuat,a*.80);
          #endif
        }`, 64); gfx.scene.add(m); this.L.push({ m, u, A, B, w: null, k: 0 });
    }
  }
  get meshes() { return this.L.map(q => q.m); }
  mulai(siapa, merah = 0) { const q = this.L.find(l => l.w === siapa) || this.L.find(l => !l.w) || this.L[0]; q.w = siapa; q.hidup = 1; q.n0 = null; q.lama = 0; q.u.uK.value.set(0, Math.floor(Math.random() * 90), merah, 0); return q; }
  // B: the helmet on its strap; O: the middle of the picture's world; lebih: how far beyond the helmet the band reaches
  ikut(q, B, O, lebih = .24) { if (q.n0 === null) q.n0 = B.nj; const most = Math.min(B.J.length - 1, Math.max(1, B.nj - q.n0)); for (let i = 0; i < N; i++) { const j = B.J[Math.min(most, i * 2)], a = q.A[i], b = q.B[i], dx = j.c.x - j.h.x, dy = j.c.y - j.h.y, dz = j.c.z - j.h.z, l = Math.hypot(dx, dy, dz) || 1, k = 1 + lebih / l; a.set(j.h.x + dx * .30 - O.x, j.h.y + dy * .30 - O.y, j.h.z + dz * .30 - O.z, 0); b.set(j.h.x + dx * k - O.x, j.h.y + dy * k - O.y, j.h.z + dz * k - O.z, 0); } q.lama = 0; }
  lepas(q) { if (q) q.hidup = 0; }
  step(dt) { for (const q of this.L) { if (!q.w) continue; q.k += ((q.hidup ? 1 : 0) - q.k) * (1 - Math.exp(-dt * (q.hidup ? 60 : 13))); if (!q.hidup && dt > 0) { const e = 1 - Math.exp(-dt * 9); for (let i = N - 1; i > 0; i--) { q.A[i].lerp(q.A[i - 1], e); q.B[i].lerp(q.B[i - 1], e); } } q.u.uK.value.x = q.k; q.m.visible = q.k > .03; if (!q.hidup && q.k < .03) { q.w = null; q.m.visible = false; } } }
  hide() { for (const q of this.L) { q.w = null; q.m.visible = false; } }
}

// ---- the star. jenis: 0 it lands, 1 it lands with everything he has, 2 on the ground: a ring runs out from there, 3 he goes or comes out of nowhere
export class Bintang {
  constructor(gfx, most = 6) {
    const r = dadu(11), g = kartu(24, i => [r(), r(), r(), r(), i < 1 ? 0 : i < 2 ? 1 : i < 3 ? 2 : 3]); this.L = []; this.i = 0;
    for (let i = 0; i < most; i++) {
      const u = { uO: { value: new T.Vector4() }, uD: { value: new T.Vector4() }, uT: { value: 9 } }, m = jala(g, 'bintang', u, `attribute vec4 aS; uniform vec4 uO,uD; uniform float uT; ${VAR} varying vec4 vE; varying vec4 vK;
        void main(){ float k=uD.z,j=uD.w,t=uT,a=0.,b=position.z,u=0.; vec3 o=uO.xyz,z=normalize(o-cameraPosition),x=normalize(cross(z,vec3(0.,1.,0.))),y=cross(x,z),p=o;
          if(b<.5){ float life=j>.5&&j<1.5?.115:j>2.5?.09:.080; u=clamp(t/life,0.,1.); float R=k*(j>.5&&j<1.5?.36:j>1.5&&j<2.5?.24:j>2.5?.18:.25)*(.45+.55*(1.-pow(1.-u,5.))),an=uO.w*6.2831; vec2 q=vec2(position.x*cos(an)-position.y*sin(an),position.x*sin(an)+position.y*cos(an)); p=o+(x*q.x+y*q.y)*R; a=step(t,life); }
          else if(b<1.5){ float life=.15; u=clamp(t/life,0.,1.); p=o+(x*position.x+y*position.y)*k*mix(.12,j>2.5?.40:.42,1.-pow(1.-u,3.)); a=step(t,life)*step(.5,j); }
          else if(b<2.5){ float life=.42; u=clamp(t/life,0.,1.); p=vec3(o.x+position.x*k*mix(.3,2.0,1.-pow(1.-u,2.6)),uD.y+.045,o.z+position.y*k*mix(.3,2.0,1.-pow(1.-u,2.6))); a=step(t,life)*step(1.5,j)*step(j,2.5); }
          else { float life=.20+.30*aS.w,an=6.2831*aS.x; u=clamp(t/life,0.,1.); vec2 f=vec2(sin(uD.x),-cos(uD.x)),s=vec2(-f.y,f.x); float up=j>1.5&&j<2.5?3.2:1.2; vec3 v0=vec3(f.x*(1.6+cos(an)*2.8)+s.x*sin(an)*3.2,up+3.4*aS.z,f.y*(1.6+cos(an)*2.8)+s.y*sin(an)*3.2)*(.7+.9*aS.y)*sqrt(k); p=o+v0*t*(1.-.35*t)-vec3(0.,4.4*t*t,0.); float g_=t*(7.+16.*aS.y)+aS.x*6.,sz=(.012+.030*aS.z*aS.z)*sqrt(k)*(1.-u*u); p+=(x*(position.x*cos(g_)-position.y*sin(g_))+y*(position.x*sin(g_)+position.y*cos(g_)))*sz; a=step(t,life)*step(aS.w,.40+.4*k); }
          vE=vec4(position.xy,b,aS.y); vK=vec4(a,j,u,uO.w); ${SAMA} if(b<2.) p+=normalize(cameraPosition-p)*.20; gl_Position=a>.003?projectionMatrix*viewMatrix*vec4(p,1.):vec4(0.,0.,-9.,1.); }`,
        `varying vec4 vE; varying vec4 vK; float as_(vec2 p){ return sqrt(abs(p.x))+sqrt(abs(p.y)); }
        void main(){ float b=vE.z,j=vK.y,u=vK.z,a=vK.x; ${KUAT} vec3 lime=j>2.5?vec3(.35,1.,.62):vec3(.56,1.,.14),amb=vec3(1.,.60,.08),c; vec2 p=vE.xy;
          if(b<.5){ vec2 q=vec2(p.x-p.y,p.x+p.y)*.7071*1.62; float f=min(as_(p),as_(q)),w=.035,h=smoothstep(.30,1.,u); a*=smoothstep(1.,1.-w,f)*smoothstep(h*1.02-w,h*1.02,f+.02); c=mix(vec3(1.),mix(lime,amb,step(.55,vK.w)),smoothstep(.70,.74,f)); }
          else if(b<1.5){ float r=length(p),w=mix(.075,.016,u); a*=smoothstep(1.-w,1.-w*.4,r)*smoothstep(1.,.985,r)*(1.-u)*.50; c=mix(lime,vec3(1.),.35); }
          else if(b<2.5){ float r=length(p),an=atan(p.y,p.x),w=mix(.17,.03,sqrt(u)),n=hash(vec2(floor(an*14.),vK.w*17.)); a*=smoothstep(1.-w,1.-w*.35,r-.10*n)*smoothstep(1.,.985,r)*(1.-u)*(.35+.30*n); c=mix(amb,vec3(1.),smoothstep(.9,1.,r)); }
          else { a*=step(abs(p.x)*(.7+.6*vE.w)+abs(p.y),1.); c=mix(amb,mix(vec3(1.),lime,step(.55,vE.w)),step(.35,vE.w)); }
          if(a<.01) discard;
          #ifdef SAFE
            gl_FragColor=vec4(c*a*kuat*.95,a);
          #else
            gl_FragColor=vec4(c*a*kuat*1.15,a*.94);
          #endif
        }`, 67); gfx.scene.add(m); this.L.push({ m, u, t: 9 });
    }
  }
  get meshes() { return this.L.map(q => q.m); }
  // x, y, z: where, seen from the middle of the picture's world; lantai: how high the ground is there; th: which way the bits fly
  mulai(jenis, x, y, z, th, k = 1, lantai = 0) { const q = this.L[this.i = (this.i + 1) % this.L.length]; q.t = 0; q.u.uO.value.set(x, y, z, Math.random()); q.u.uD.value.set(th, lantai, k, jenis); q.u.uT.value = 0; q.m.visible = true; }
  step(dt) { for (const q of this.L) if (q.m.visible) { q.t += dt; q.u.uT.value = q.t; if (q.t > .55) q.m.visible = false; } }
  hide() { for (const q of this.L) q.m.visible = false; }
}

// ---- what is left of him: his own shape, glowing at the edges, falling apart into dots
// what he turns into when he comes apart: green by himself, with something else in his hand the colour of that (w: how much of it)
export const uWar = { value: new T.Vector4(.16, .62, 1, 0) };
export class Hantu {
  constructor(gfx, bentuk, most = 4) {
    const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'aX', 'aJ']) g.setAttribute(k, bentuk.attributes[k]); g.setIndex(bentuk.index); g.boundingSphere = BESAR; this.L = []; this.i = 0;
    for (let i = 0; i < most; i++) {
      const u = { uRg: { value: new Float32Array(NJ * 12) }, uA: { value: new T.Vector4(0, 0, 0, 0) }, uWar }, m = jala(g, 'hantu', u, `attribute vec4 aX; ${RIG} ${VAR} varying vec3 vN,vQ; void main(){ vec4 q=vec4(position,1.); vec3 n=normal; rig_(q,n); vQ=position; vec3 p=(modelMatrix*vec4(q.xyz,1.)).xyz; vN=n; ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        `uniform vec4 uA,uWar; varying vec3 vN,vQ; void main(){ float k=uA.x; vec3 v=normalize(cameraPosition-vW); float f=pow(1.-abs(dot(normalize(vN),v)),1.6),n=hash(floor(vQ.xy*vec2(34.,26.))+floor(vQ.z*30.)*7.); if(n>k*1.35) discard; ${KUAT} vec3 c=mix(mix(mix(vec3(.10,.95,.42),vec3(.62,1.,.18),uA.y),uWar.xyz,uWar.w),vec3(1.),f*.8+smoothstep(.16,.0,k*1.35-n)*.6); float a=(uA.z+(1.-uA.z)*f)*min(1.,k*1.6)*uA.w; if(a<.004) discard;
          #ifdef SAFE
            gl_FragColor=vec4(c*a*kuat*.62,a*.72);
          #else
            gl_FragColor=vec4(c*a*kuat*.80,a*.55);
          #endif
        }`, 62); gfx.scene.add(m); this.L.push({ m, u, t: 9, T: 1 });
    }
  }
  get meshes() { return this.L.map(q => q.m); }
  // R: his joints as they are now, x y z: where those are measured from. lama: how long he lingers, padat: how solid
  // aku: who left it (x, z), it only shows once he has moved out of it, so that it never lies over his own arms and legs
  cap(R, x, y, z, lama = .28, padat = .25, warna = 0, aku = null) { const q = this.L[this.i = (this.i + 1) % this.L.length]; q.u.uRg.value.set(R); q.m.position.set(x, y, z); q.t = 0; q.T = lama; q.aku = aku; if (aku) { q.x0 = aku.x; q.z0 = aku.z; } q.u.uA.value.set(1, warna, padat, aku ? 0 : 1); q.m.visible = true; return q; }
  step(dt) { for (const q of this.L) if (q.m.visible) { q.t += dt; const k = 1 - q.t / q.T, A = q.u.uA.value; A.x = k; if (q.aku) { const d = Math.max(0, Math.min(1, (Math.hypot(q.aku.x - q.x0, q.aku.z - q.z0) - .45) / .65)); A.w = d * d * (3 - 2 * d); } if (k <= 0) q.m.visible = false; } }
  hide() { for (const q of this.L) q.m.visible = false; }
}

// ---- splinters of light: off his bones and away to where the helmet is, or together again into him
const SM = 110;
export class Serpih {
  constructor(gfx, most = 2) {
    const r = dadu(23), tul = [...Array(NJ).keys()].filter(j => j && ![9, 17, 13, 21].includes(j)), g = kartu(SM, () => { const j = tul[Math.floor(r() * tul.length)]; return [j + .1, UP[j] + .1, r(), r(), r()]; }); this.L = []; this.i = 0;
    for (let i = 0; i < most; i++) {
      const J = Array.from({ length: NJ }, () => new T.Vector4()), u = { uJ: { value: J }, uE: { value: new T.Vector4() }, uT: { value: new T.Vector4(9, .2, 0, 0) }, uWar }, m = jala(g, 'serpih', u, `attribute vec4 aS; uniform vec4 uJ[${NJ}],uE,uT; ${VAR} varying vec4 vE;
        void main(){ int i=int(aS.x),k=int(aS.y); float r1=aS.z,r2=aS.w,r3=position.z,an=6.2831*fract(r1*7.3+r2),t=uT.x/uT.y; vec3 s=mix(uJ[i].xyz,uJ[k].xyz,r1)+vec3(cos(an),r3*1.6-.8,sin(an))*.075,e=uE.xyz+vec3(cos(an*3.),r2*2.-1.,sin(an*3.))*.16*r3; float u=clamp((t-.42*r2)/.58,0.,1.); if(uT.z>.5) u=1.-clamp((t-.30*r2)/.62,0.,1.);
          float q=u*u*(1.6-.6*u); vec3 d=e-s; float l=max(length(d),.001); d/=l; vec3 w=normalize(cross(d,vec3(.13,1.,.21))),v=cross(w,d); float swl=sin(3.1416*u)*(.10+.34*r3)*min(1.,l*.6); vec3 p=s+d*l*q+(w*cos(an+u*5.)+v*sin(an+u*5.))*swl,z=normalize(p-cameraPosition),n=normalize(cross(d,z));
          float g=(.010+.020*r3)*(1.-.4*u),ln=g*(1.2+22.*u*(1.-u)*min(1.6,l*.5)); p+=n*position.x*g+d*position.y*ln; float a=uT.z>.5?smoothstep(0.,.10,1.-u)*step(.001,u+.02):step(.0,t-.42*r2)*(1.-smoothstep(.86,1.,u)); vE=vec4(position.xy,r2,a*step(uT.x,uT.y*1.02)); ${SAMA} gl_Position=vE.w>.003?projectionMatrix*viewMatrix*vec4(p,1.):vec4(0.,0.,-9.,1.); }`,
        `uniform vec4 uWar; varying vec4 vE; void main(){ float a=vE.w*step(abs(vE.x)+abs(vE.y)*.92,1.); if(a<.01) discard; ${KUAT} vec3 c=mix(vec3(1.),mix(mix(vec3(.45,1.,.30),vec3(1.,.72,.18),step(.80,vE.z)),uWar.xyz,uWar.w),smoothstep(.0,.8,abs(vE.x)+abs(vE.y)*.6)); gl_FragColor=vec4(c*a*kuat,a*.9); }`, 66); gfx.scene.add(m); this.L.push({ m, u, J, t: 9 });
    }
  }
  get meshes() { return this.L.map(q => q.m); }
  // P: where his joints are (NJ places, seen from x, y, z), e: where they go. datang: they come together instead
  mulai(P, x, y, z, ex, ey, ez, lama = .22, datang = 0) { const q = this.L[this.i = (this.i + 1) % this.L.length]; for (let j = 0; j < NJ; j++) q.J[j].set(P[j].x + x, P[j].y + y, P[j].z + z, 0); q.u.uE.value.set(ex, ey, ez, 0); q.t = 0; q.T = lama; q.u.uT.value.set(0, lama, datang, 0); q.m.visible = true; }
  step(dt) { for (const q of this.L) if (q.m.visible) { q.t += dt; q.u.uT.value.x = q.t; if (q.t > q.T) q.m.visible = false; } }
  hide() { for (const q of this.L) q.m.visible = false; }
}
