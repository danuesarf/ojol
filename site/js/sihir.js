// What the big attacks are made of, whatever the element: things that fly about, lumps of road, rings that run along the ground, cracks that glow, a street that goes dark round it all, and the
// one white-and-black picture at the moment it lands. Meshes that never change and a few numbers each; works in safe drawing as well.
import { T, U, V3, FRAG_LIB } from './gfx.js';

export const JAUH = new T.Sphere(V3(), 1e4), PRE = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
// the street and the sky are painted up to 51; what makes them dark comes at 52, those who fight and what they hold at 53, everything one sees through after that
export const URUT = 52;
export const VAR = 'varying vec3 vW; varying vec3 vS0,vS1;', SAMA = 'vW=p; vS0=vec3(0.); vS1=vec3(0.);', v4 = (a = 0, b = 0, c = 0, d = 0) => ({ value: new T.Vector4(a, b, c, d) }), v3 = (a = 0, b = 0, c = 0) => ({ value: V3(a, b, c) }), v1 = x => ({ value: x });
// how bright something has to be that shines by itself: the eye of the game opens and closes with the day
export const KUAT = 'float kuat=1.05+uAmbU.g*3.4;', RIUH = `float n2_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }`;
export const dadu = q => () => (q = (q * 16807) % 2147483647) / 2147483647;
export const bentuk = (at, ix) => { const g = new T.BufferGeometry(); for (const k in at) g.setAttribute(k, new T.BufferAttribute(new Float32Array(at[k][0]), at[k][1])); if (ix) g.setIndex(ix); g.boundingSphere = JAUH; return g; };
export const jala = (g, nama, geo, u, v, f, urut, x = PRE) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ name: nama, ...x, uniforms: { ...U, ...u }, vertexShader: v, fragmentShader: FRAG_LIB + f })); m.frustumCulled = false; m.renderOrder = urut; m.visible = false; g.scene.add(m); return m; };

// ---- things that fly: sparks and embers (0), drops (1), smoke and mist (2), splinters (3), long rays of light that shoot out (4)
const RUPA = {
  bara: { j: 0, w: [[1, .82, .45], [1, .22, .03]], k: 7 }, tetes: { j: 1, w: [[.62, .86, .92], [.86, .95, 1]], k: 1 }, kabut: { j: 2, w: [[.72, .84, .90], [.60, .74, .82]], k: 1 }, debu: { j: 2, w: [[.36, .31, .25], [.30, .26, .22]], k: 1 }, asap: { j: 2, w: [[.10, .09, .09], [.05, .05, .055]], k: 1 }, serpih: { j: 3, w: [[.10, .095, .09], [.06, .055, .05]], k: 1 }, sinar: { j: 4, w: [[1, 1, 1], [.5, .8, 1]], k: 5 },
};
const NT = 96; let gT = null; const tabur_ = () => { if (gT) return gT; const r = dadu(11), p = [], s = [], q = [], ix = []; for (let i = 0; i < NT; i++) { const a = [r(), r(), r(), r()], b = [r(), r()]; for (let k = 0; k < 4; k++) { p.push(k & 1 ? 1 : -1, k >> 1 ? 1 : -1, i / NT); s.push(...a); q.push(...b); } ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); } return gT = bentuk({ position: [p, 3], aS: [s, 4], aT: [q, 2] }, ix); };
const VT = `attribute vec4 aS; attribute vec2 aT; uniform vec4 uO,uR,uV,uG,uS,uL,uK; ${VAR} varying vec4 vE; varying vec3 vK;
  void main(){ float T=uL.x,D=uG.w,life=uS.w*(.55+.45*aT.x),b=aS.w*D,t=T-b,n=0.; vec3 p=vec3(0.); float ok=step(position.z,uL.w);
    if(uL.y>.0){ float P=max(D,life); n=floor(max(t,0.)/P); t-=n*P; if(b+n*P>uL.y) ok=0.; } if(t<0.||t>life) ok=0.;
    float s1=fract(aS.x+n*.618),s2=fract(aS.y+n*.381),s3=fract(aS.z+n*.755),u=clamp(t/life,0.,1.),an=uO.w+(s1-.5)*uL.z; vec2 d=vec2(sin(an),-cos(an)),g=vec2(-d.y,d.x);
    vec3 v=vec3(d.x,0.,d.y)*mix(uV.x,uV.y,aT.y*sqrt(aT.y))+vec3(0.,mix(uV.z,uV.w,fract(s2*7.31+s1*3.7)),0.)+vec3(g.x,0.,g.y)*uG.z; float r0=mix(uR.x,uR.y,s2); vec3 o=uO.xyz+vec3(d.x*r0,mix(uR.z,uR.w,s3),d.y*r0);
    float k=max(uG.y,.02),e=(1.-exp(-k*t))/k,z=exp(-k*t); vec3 q=o+v*e-vec3(0.,uG.x*(t-e)/k,0.),w=v*z-vec3(0.,uG.x*(1.-z)/k,0.); float ln=uO.y-uR.z; if(q.y<uK.w+.015&&uG.x>.5){ if(uK.x<1.5&&uK.x>.5) ok=0.; q.y=uK.w+.015; w*=.05; }
    vec3 to=q-cameraPosition; float px=length(to)*.0014,sz=mix(uS.x,uS.y,aT.x); vec3 up,rt;
    if(uK.x>1.5&&uK.x<2.5){ sz*=mix(.45,1.,sqrt(u)); float a=6.2831*s3+(s1-.5)*t*.7; vec3 zz=normalize(to),x=normalize(cross(zz,vec3(0.,1.,0.))),y=cross(x,zz); rt=x*cos(a)+y*sin(a); up=y*cos(a)-x*sin(a); p=q+(rt*position.x+up*position.y)*sz; }
    else if(uK.x>2.5&&uK.x<3.5){ float a=t*(5.+17.*s1)+s2*6.; up=vec3(cos(a),sin(a),sin(a*.7+1.)); up/=length(up); rt=normalize(cross(up,to)); p=q+(rt*position.x*.7+up*position.y)*max(sz,px); }
    else { float l=length(w); up=w/max(l,1e-3); rt=normalize(cross(up,to)+1e-5); p=q+rt*position.x*max(sz*(1.-.5*u),px)+up*position.y*(sz+l*uS.z); }
    vE=vec4(position.xy,s3,u); vK=vec3(ok,s1,length(w)); ${SAMA} gl_Position=ok>.5?projectionMatrix*viewMatrix*vec4(p,1.):vec4(0.,0.,-9.,1.); }`;
const FT = `uniform vec4 uK; uniform vec3 uC1,uC2; varying vec4 vE; varying vec3 vK;
  void main(){ float j=uK.x,u=vE.w,a=uK.z; vec3 c=mix(uC1,uC2,smoothstep(0.,.9,u)); ${KUAT}
    if(j<.5||j>3.5){ a*=(1.-vE.x*vE.x)*smoothstep(-1.,.7,vE.y)*smoothstep(1.,.86,vE.y)*(1.-u*u); if(j<.5) a*=.55+.45*sin(u*60.+vE.z*40.); if(a<.018) discard; c=mix(c,vec3(1.),.45*(1.-abs(vE.x))*(1.-u)); gl_FragColor=vec4(c*a*uK.y*kuat*.42,a*.25); return; }
    if(j<1.5){ float w=mix(.35,1.,smoothstep(-1.,.55,vE.y)),x=vE.x/w,e=1.-x*x-vE.y*vE.y; a*=smoothstep(0.,.40,e)*(1.-u*u*u)*.80; if(a<.01) discard; float ku=.34+uAmbU.g*1.0; c=mix(uC1*.45,uC2*1.5,smoothstep(.35,.0,length(vec2(x+.25,vE.y-.35)))*.9+.35*smoothstep(.5,.0,e))*ku+uSunCol*.08; gl_FragColor=vec4(c*a,a); return; }
    if(j<2.5){ float r=length(vE.xy); vec2 q=vE.xy*.13+vec2(vK.y*7.,vE.z*5.+uTime*.012); float n=texture2D(tNoi,q).r*.62+texture2D(tNoi,q*2.7+.31).r*.38; a*=smoothstep(1.,.15,r+(.52-n)*1.7)*(1.-u)*smoothstep(0.,.10,u); if(a<.004) discard; float ku=.13+uAmbU.g*1.0; vec3 li=vec3(ku)*(.75+.45*vE.y*.5+.35*n)+lampLight(vec3(0.,1.,0.))*.30; gl_FragColor=vec4(c*li*uK.y*a,a); return; }
    if(max(abs(vE.x),abs(vE.y))>.55+.45*fract(vE.z*9.7)) discard; float ku=.30+uAmbU.g*.9; a*=smoothstep(1.,.85,u); gl_FragColor=vec4(c*(ku+.4*uSunCol)*a,a); }`;
export class Tabur {
  constructor(g, most = 10, urut = 62) { this.L = []; for (let i = 0; i < most; i++) { const u = { uO: v4(), uR: v4(), uV: v4(), uG: v4(), uS: v4(), uL: v4(), uK: v4(), uC1: v3(), uC2: v3() }; this.L.push({ u, m: jala(g, 'tabur', tabur_(), u, VT, FT, urut), t: 9, akhir: 0 }); } this.i = 0; }
  get meshes() { return this.L.map(q => q.m); }
  // rupa: see RUPA; o: n (share of the lot), arah (heading), busur (how wide), r [from, to], h [from, to], v [outwards from, to], up [from, to], g, seret (drag), pusar, jeda (spread of births), terus (keeps coming until), sz [from, to], ulur, umur, a, warna, terang
  mulai(rupa, x, y, z, o = {}) { let q = this.L.find(q => q.t > q.akhir); if (!q) q = this.L[this.i = (this.i + 1) % this.L.length]; const R = RUPA[rupa], u = q.u, w = o.warna || R.w, r = o.r || [0, 0], h = o.h || [0, 0], v = o.v || [1, 4], up = o.up || [1, 4], sz = o.sz || [.01, .03];
    u.uO.value.set(x, y, z, o.arah || 0); u.uR.value.set(r[0], r[1], h[0], h[1]); u.uV.value.set(v[0], v[1], up[0], up[1]); u.uG.value.set(o.g ?? 9.8, o.seret ?? .4, o.pusar || 0, o.jeda || 0); u.uS.value.set(sz[0], sz[1], o.ulur ?? .02, o.umur || 1); u.uL.value.set(0, o.terus || 0, o.busur ?? 6.2832, o.n ?? 1); u.uK.value.set(R.j, o.terang ?? R.k, o.a ?? 1, o.lantai ?? y); u.uC1.value.set(...w[0]); u.uC2.value.set(...w[1]); q.t = 0; q.akhir = Math.max(o.terus || 0, o.jeda || 0) + (o.umur || 1); q.m.visible = true; q.ikut = o.ikut || null; return q; }
  tick(dt) { for (const q of this.L) { if (!q.m.visible) continue; q.t += dt; q.u.uL.value.x = q.t; if (q.ikut) q.ikut(q.u.uO.value, q); if (q.t > q.akhir) q.m.visible = false; } }
  habis() { for (const q of this.L) { q.t = 9; q.akhir = 0; q.m.visible = false; } }
}

// ---- lumps of road: broken faces, thrown up, they turn, fall and lie there; or they hang in the air round the middle of it all
const NB = 26; let gB = null; const bongkah_ = () => {
  if (gB) return gB; const r = dadu(29), P = [], N = [], S = [], Q = []; for (let i = 0; i < NB; i++) { const s = [r(), r(), r(), r()], q = [r(), r(), i / NB], sx = .55 + r() * .9, sy = .35 + r() * .6, sz = .5 + r() * .8, c = []; for (let k = 0; k < 8; k++) { const f = () => .74 + r() * .5; c.push([(k & 1 ? 1 : -1) * sx * f(), (k & 2 ? 1 : -1) * sy * f(), (k & 4 ? 1 : -1) * sz * f()]); }
    for (const [a, b, d, e] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) for (const t of [[a, b, d], [a, d, e]]) { const [x, y, z] = t.map(k => V3(...c[k])), n = y.clone().sub(x).cross(z.clone().sub(x)).normalize(); for (const k of t) { P.push(...c[k]); N.push(n.x, n.y, n.z); S.push(...s); Q.push(...q); } } }
  return gB = bentuk({ position: [P, 3], normal: [N, 3], aS: [S, 4], aT: [Q, 3] }, null); };
const VB = `attribute vec4 aS; attribute vec3 aT; uniform vec4 uO,uR,uV,uG,uS,uL,uK; ${VAR} varying vec3 vN,vP; varying float vA;
  mat3 putar(vec3 a,float s){ float c=cos(s),i=sin(s),o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*i,o*a.z*a.x-a.y*i,o*a.x*a.y-a.z*i,o*a.y*a.y+c,o*a.y*a.z+a.x*i,o*a.z*a.x+a.y*i,o*a.y*a.z-a.x*i,o*a.z*a.z+c); }
  void main(){ float t=uL.x-aS.w*uG.w,ok=step(aT.z,uL.w)*step(0.,t),an=uO.w+(aS.x-.5)*uL.z,sz=mix(uS.x,uS.y,aT.x*aT.x),up=mix(uV.z,uV.w,aS.y),out_=mix(uV.x,uV.y,aS.z),r0=mix(uR.x,uR.y,aT.y),g=uG.x; vec2 d=vec2(sin(an),-cos(an)); vec3 q; float sp=1.,mt=0.;
    if(uK.x<.5){ float ta=(up+sqrt(up*up+2.*g*max(uR.z,0.)))/g,tb=ta+up*.44/g,x; float y; if(t<ta){ y=uR.z+up*t-.5*g*t*t; x=t; mt=t; } else if(t<tb){ float s=t-ta; y=up*.22*s-.5*g*s*s; x=ta+s*.45; mt=ta+s*.5; } else { y=0.; x=ta+(tb-ta)*.45; mt=ta+(tb-ta)*.5; } q=vec3(d.x*(r0+out_*x),max(y,0.)+sz*.28,d.y*(r0+out_*x)); }
    else { float n=smoothstep(0.,.6,t),a2=an+t*uG.z*(.5+aS.z); d=vec2(sin(a2),-cos(a2)); q=vec3(d.x*r0,(uR.z+uR.w*aS.y)*n+sin(t*1.7+aS.x*20.)*.08,d.y*r0); mt=t*.5; if(uL.y>0.&&uL.x>uL.y){ float s=uL.x-uL.y; q.xz+=d*out_*s; q.y=max(sz*.28,q.y+up*s-.5*9.8*s*s); mt+=s*2.; } }
    vec3 ax=normalize(aS.xyz-.5+.001); mat3 M=putar(ax,mt*(4.+9.*aS.w)+aS.x*6.); float lahir=smoothstep(0.,.05,t),mati=1.-smoothstep(uS.w-.8,uS.w,uL.x); vec3 p=uO.xyz+q+M*(position*sz*lahir*(uK.x>.5?1.:mati)); vN=M*normal; vP=position*sz+aS.xyz*3.; vA=ok*step(.001,mati); ${SAMA} gl_Position=vA>.5?projectionMatrix*viewMatrix*vec4(p,1.):vec4(0.,0.,-9.,1.); }`;
const FB = `uniform vec4 uK; uniform vec3 uC1; varying vec3 vN,vP; varying float vA; void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); float n=texture2D(tNoi,vP.xy*.31+vP.z*.17).r,h=hash(floor(vP.xz*46.)+floor(vP.y*46.)); vec3 al=mix(vec3(.045,.046,.050),vec3(.13,.125,.12),n*.7+h*.3); vec3 c=lit(al,N,V,.8,0.,.6+.4*n,1.); ${KUAT} float ret=smoothstep(.034,.0,abs(n-.5))*uK.z; c+=uC1*(ret*2.2+uK.y*max(dot(N,normalize(vec3(0.,.15,0.)-V*.2)),0.)*.10)*kuat; gl_FragColor=vec4(fog(c,-V,distance(vW,cameraPosition)),1.); }`;
export class Bongkah {
  constructor(g, most = 4) { this.L = []; for (let i = 0; i < most; i++) { const u = { uO: v4(), uR: v4(), uV: v4(), uG: v4(), uS: v4(), uL: v4(), uK: v4(), uC1: v3() }; this.L.push({ u, m: jala(g, 'bongkah', bongkah_(), u, VB, FB, URUT + 1, { side: T.DoubleSide }), t: 9, akhir: 0 }); } }
  get meshes() { return this.L.map(q => q.m); }
  // melayang: hang round the middle until `lepas`; retak: glowing cracks in them; sinar: light from the middle on their sides
  mulai(x, y, z, o = {}) { const q = this.L.find(q => !q.m.visible) || this.L.reduce((a, b) => a.t > b.t ? a : b), u = q.u, r = o.r || [.2, 1], v = o.v || [1, 4], up = o.up || [3, 7], sz = o.sz || [.06, .28], h = o.h || [0, 0]; u.uO.value.set(x, y, z, o.arah || 0); u.uR.value.set(r[0], r[1], h[0], h[1]); u.uV.value.set(v[0], v[1], up[0], up[1]); u.uG.value.set(o.g ?? 11, 0, o.pusar || 0, o.jeda || 0); u.uS.value.set(sz[0], sz[1], 0, o.umur || 4); u.uL.value.set(0, o.lepas || 0, o.busur ?? 6.2832, o.n ?? 1); u.uK.value.set(o.melayang ? 1 : 0, o.sinar ?? 0, o.retak ?? 0, 0); u.uC1.value.set(...(o.warna || [1, .4, .1])); q.t = 0; q.akhir = o.umur || 4; q.m.visible = true; return q; }
  tick(dt) { for (const q of this.L) { if (!q.m.visible) continue; q.t += dt; q.u.uL.value.x = q.t; if (q.t > q.akhir) q.m.visible = false; } }
  habis() { for (const q of this.L) q.m.visible = false; }
}

// ---- rings along the ground: a ragged front that runs outwards (0), circles of a warning that close in (1), wet or scorched ground (2), round ripples (3)
const cakram_ = (() => { let g = null; return () => { if (g) return g; const M = 144, E = 7, p = [], ix = []; for (let j = 0; j <= M; j++) for (let e = 0; e <= E; e++) p.push(j / M, e / E, 0); for (let j = 0; j < M; j++) for (let e = 0; e < E; e++) { const b = j * (E + 1) + e, c = b + E + 1; ix.push(b, c, c + 1, b, c + 1, b + 1); } return g = bentuk({ position: [p, 3] }, ix); }; })();
const VC = `uniform vec4 uO,uK,uL; ${VAR} varying vec3 vE; void main(){ float a=position.x*6.28318530718,s=position.y,j=uK.x,R=uL.z,r,y=.03; if(j<.5){ float w=uL.w*(1.+.16*sin(a*5.+uK.w)+.10*sin(a*11.-uK.w*2.)); r=max(R*(1.+.045*sin(a*3.+uK.w)+.022*sin(a*9.+uK.w*3.)+.010*sin(a*23.))-w*(1.-s),0.); float h=sin(min(s,.86)/.86*1.5708); y=.03+uO.w*h*h*(.62+.22*sin(a*13.+uK.w*5.+uL.x*9.)+.16*sin(a*29.-uK.w*3.-uL.x*14.))*smoothstep(1.02,.86,s); } else r=R*s; vec3 p=uO.xyz+vec3(cos(a)*r,y,sin(a)*r); vE=vec3(r,s,a); ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FC = `uniform vec4 uK,uL; uniform vec3 uC1,uC2; varying vec3 vE; ${RIUH}
  void main(){ float j=uK.x,t=uL.x,a=uK.z,s=vE.y; ${KUAT} vec2 q=vW.xz;
    if(j<.5){ float n=n2_(vec2(vE.z*9.,vE.x*1.7-t*9.))*.6+n2_(vec2(vE.z*23.,vE.x*4.-t*17.))*.4,f=smoothstep(.0,.92,s)*smoothstep(1.,.93,s); a*=smoothstep(.62-.62*s,1.02-.42*s,n+.28*s)*f; if(a<.015) discard; vec3 c=mix(uC2,uC1,smoothstep(.45,.95,s*.8+n*.3)); gl_FragColor=uK.y>.0?vec4(c*a*uK.y*kuat,a*.30):vec4(c*(.17+uAmbU.g*1.2)*a,a); return; }
    if(j<1.5){ float R=uL.z,r=vE.x/R,w=fwidth(r)*1.3,k1=1.-uL.w*uL.w,tepi=smoothstep(w*1.5+.018,w*.5+.006,abs(r-.975)),tutup=smoothstep(w*1.5+.014,w*.3,abs(r-k1*.97))*step(.03,k1),gr=smoothstep(.42,.5,abs(fract(vE.z*3.8197)-.5)),isi=smoothstep(k1-.02,k1+.05,r)*(.24+.14*uL.w)*(.72+.28*smoothstep(.45,.55,fract(r*7.-t*2.6)))+.07; float g=clamp(tepi*(1.-.75*gr)+tutup*.85,0.,1.),f=max(g*.92,isi*.95)*step(r,1.); a*=f; if(a<.02) discard; vec3 c=mix(uC1*.80,mix(uC1,uC2,.75)*1.35,g); gl_FragColor=vec4(c*a*uK.y*(.42+uAmbU.g*1.35),a); return; }
    if(j<2.5){ float n=texture2D(tNoi,q*.11).r*.6+texture2D(tNoi,q*.41+.2).r*.4; a*=smoothstep(1.,.55,s+(n-.5)*.7); if(a<.004) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vec3((n-.5)*.08,1.,(texture2D(tNoi,q*.13+.5).r-.5)*.08)); float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.); vec3 c=uC2*(.2+uAmbU.g*.6)+(uK.y>0.?envRefl(reflect(-V,N),.05)*fr*uK.y*.42:vec3(0.)); float gn=uK.y>0.?smoothstep(.38,.62,n+.18*(1.-s)):1.; gl_FragColor=vec4(c*a*gn,a*gn*(uK.y>0.?.36+.18*fr:.85)); return; }
    float w=.5+.5*sin((vE.x-t*3.2)*16.); w=pow(w,6.)*smoothstep(uL.z,uL.z*.2,vE.x)*smoothstep(t*3.2,t*3.2-.6,vE.x); a*=w; if(a<.004) discard; gl_FragColor=vec4(uC1*a*(.34+uAmbU.g),a*.6); }`;
export class Cincin {
  constructor(g, most = 7, urut = 57) { this.L = []; for (let i = 0; i < most; i++) { const u = { uO: v4(), uK: v4(), uL: v4(), uC1: v3(), uC2: v3() }; this.L.push({ u, m: jala(g, 'cincinTanah', cakram_(), u, VC, FC, urut), t: 9, o: {} }); } }
  get meshes() { return this.L.map(q => q.m); }
  // jenis 0..3 (above). r [from, to], lebar, tinggi, umur, terang (0: lit by the street, more: shines), warna, a
  mulai(jenis, x, y, z, o = {}) { const q = this.L.find(q => !q.m.visible) || this.L.reduce((a, b) => a.t / (a.o.umur || 1) > b.t / (b.o.umur || 1) ? a : b), w = o.warna || [[1, 1, 1], [.5, .8, 1]]; q.o = { r: [0, 5], umur: .6, a: 1, lebar: 1.4, ...o, jenis }; q.t = 0; q.u.uO.value.set(x, y, z, o.tinggi || 0); q.u.uK.value.set(jenis, o.terang ?? 0, 0, (x * 3.7 + z * 1.9) % 6.28); q.u.uC1.value.set(...w[0]); q.u.uC2.value.set(...w[1]); q.m.visible = true; q.m.renderOrder = o.urut ?? (jenis === 2 ? 56 : 57); this.set(q); return q; }
  set(q) { const o = q.o, u = Math.min(1, q.t / o.umur), e = o.jenis ? u : 1 - (1 - u) ** 2.4, L = q.u.uL.value; L.x = q.t; L.z = o.jenis === 0 ? o.r[0] + (o.r[1] - o.r[0]) * e : o.r[1]; L.w = o.jenis === 0 ? o.lebar * (.35 + .65 * Math.min(1, u * 3)) : u; q.u.uK.value.z = o.a * (o.jenis === 0 ? (1 - u) ** .8 : o.jenis === 1 ? Math.min(1, q.t * 8) : o.jenis === 2 ? Math.min(1, q.t * 3) * Math.min(1, (o.umur - q.t) / 1.6) : 1 - u); }
  tick(dt) { for (const q of this.L) { if (!q.m.visible) continue; q.t += dt; if (q.t >= q.o.umur) { q.m.visible = false; continue; } this.set(q); } }
  habis() { for (const q of this.L) q.m.visible = false; }
}

// ---- the picture itself: the street goes dark behind those who fight, the flash with its star, and the one picture in white and black
const layar_ = (() => { let g = null; return () => g ??= bentuk({ position: [[-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3] }, [0, 1, 2, 0, 2, 3]); })();
export class Layar {
  constructor(g) {
    this.g = g; const VL = `${VAR} varying vec2 vE; void main(){ vE=position.xy; vW=cameraPosition; vS0=vec3(0.); vS1=vec3(0.); gl_Position=vec4(position.xy,.999,1.); }`;
    // drawn between the street and whoever fights on it: everything already there gets darker and colder, whatever comes later does not
    this.uG = { uK: v4(), uP: v4(), uC1: v3(.30, .40, .62) }; this.gelap = jala(g, 'gelap', layar_(), this.uG, VL, `uniform vec4 uK,uP; uniform vec3 uC1; varying vec2 vE; void main(){ vec2 q=vE-uP.xy; q.x*=uP.z; float r=length(q),k=uK.x*mix(1.,smoothstep(.0,1.1,r)*.35+.65,uP.w); vec3 c=mix(vec3(1.),uC1*.20,k); if(uDir.x>.5) c=pow(c,vec3(.4545)); gl_FragColor=vec4(c,1.); }`, URUT, { depthTest: false, depthWrite: false, transparent: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); this.gelap.material.plain = true; this.mau = 0; this.kini = 0;
    // flash in the street: a hot middle, a long flat streak, a wide veil of its colour
    const VF = `uniform vec4 uO,uK; ${VAR} varying vec2 vE; void main(){ vec3 z=normalize(uO.xyz-cameraPosition),x=normalize(cross(z,vec3(0.,1.,0.))),y=cross(x,z),p=uO.xyz-z*.4+(x*position.x+y*position.y)*uO.w; vE=position.xy; ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
    this.K = []; for (let i = 0; i < 3; i++) { const u = { uO: v4(), uK: v4(), uC1: v3() }; this.K.push({ u, t: 9, umur: 1, m: jala(g, 'kilas', layar_(), u, VF, `uniform vec4 uK; uniform vec3 uC1; varying vec2 vE; void main(){ float u=uK.x,r=length(vE); if(r>1.) discard; ${KUAT} float a=pow(max(1.-r,0.),3.2)*.62*(1.-u)*smoothstep(1.,.35,r)+smoothstep(.16*(1.-u*.6),0.,r)*1.6*(1.-u)*uK.z; vec2 q=abs(vE); float st=smoothstep(.030*(1.-u),0.,q.y)*smoothstep(1.,.0,q.x)+smoothstep(.022*(1.-u),0.,q.x)*smoothstep(.75,.0,q.y)*.7; vec2 d=abs(vec2(vE.x+vE.y,vE.x-vE.y))*.7071; st+=(smoothstep(.014,0.,d.x)*smoothstep(.45,.0,d.y)+smoothstep(.014,0.,d.y)*smoothstep(.45,.0,d.x))*.6; a+=st*(1.-u)*1.2*uK.z; a-=.004; if(a<.003) discard; vec3 c=mix(uC1,vec3(1.),clamp(a*.75,0.,1.)); gl_FragColor=vec4(c*a*uK.y*kuat,min(a*.4,1.)); }`, 72, { ...PRE, depthTest: false }) }); } this.ik = 0;
    // white and black: only what shines and the two who fight are left, as ink; rays towards the middle
    this.uI = { uK: v4(), uP: v4(), uC1: v3(), uC2: v3() }; this.tinta = jala(g, 'tinta', layar_(), this.uI, VL.replace('.999', '0.'), `uniform vec4 uK,uP; uniform vec3 uC1,uC2; varying vec2 vE; ${RIUH} void main(){ vec2 q=vE-uP.xy; q.x*=uP.z; float r=length(q),a=atan(q.y,q.x),n=n2_(vec2(a*19.+uK.w,r*1.3+uK.w))*.55+n2_(vec2(a*47.-uK.w,r*2.))*.45,g=smoothstep(.62-.22*smoothstep(.5,1.6,r),.66,n)*smoothstep(uP.w,uP.w+.35,r+(n-.5)*.5); gl_FragColor=vec4(mix(uC2,uC1,g)*uK.x,1.); }`, URUT + .5, { depthTest: false, depthWrite: false, transparent: false }); this.tinta.material.plain = true;
  }
  get meshes() { return [this.gelap, this.tinta, ...this.K.map(q => q.m)]; }
  // how dark it should get, and how fast
  redup(k, laju = 5) { this.mau = k; this.laju = laju; }
  kilas(x, y, z, besar, warna, terang = 2.4, umur = .30, bintang = 1) { const q = this.K[this.ik = (this.ik + 1) % this.K.length]; q.t = 0; q.umur = umur; q.u.uO.value.set(x, y, z, besar); q.u.uC1.value.set(...warna); q.u.uK.value.set(0, terang, bintang, 0); q.m.visible = true; }
  // for `lama` seconds; P: where on the screen; balik: white rays on black instead of black on white
  inkan(lama, P, balik = 0) { this.tI = lama; this.uI.uP.value.set(P.x, P.y, this.g.cam.aspect, .22); const W = [1.0, 1.0, 1.0], B = [.004, .004, .006]; this.uI.uC1.value.set(...(balik ? W : B)); this.uI.uC2.value.set(...(balik ? B : W)); this.uI.uK.value.set(5 / Math.max(this.g.post?.uExpo.value || 1, .5), 0, 0, Math.random() * 90); this.tinta.visible = true; }
  tick(dt, P) {
    this.kini += (this.mau - this.kini) * (1 - Math.exp(-(this.laju || 5) * dt)); const on = this.kini > .01; this.gelap.visible = on; if (on) { this.uG.uK.value.x = this.kini; if (P) this.uG.uP.value.set(P.x, P.y, this.g.cam.aspect, .6); }
    for (const q of this.K) { if (!q.m.visible) continue; q.t += dt; if (q.t >= q.umur) q.m.visible = false; else q.u.uK.value.x = q.t / q.umur; } if (this.tinta.visible) { this.tI -= dt; if (this.tI <= 0) this.tinta.visible = false; }
  }
  habis() { this.mau = this.kini = 0; for (const m of this.meshes) m.visible = false; for (const q of this.K) q.t = 9; }
}

// ---- all of it together, once for the whole game
export class Kit {
  constructor(g, suluh) { this.g = g; this.suluh = suluh; this.tabur = new Tabur(g, 18); this.bongkah = new Bongkah(g, 3); this.cincin = new Cincin(g, 10); this.layar = new Layar(g); this.anak = new Set(); }
  get meshes() { return [...this.tabur.meshes, ...this.bongkah.meshes, ...this.cincin.meshes, ...this.layar.meshes]; }
  // P: where on the screen the middle of it is, -1 .. 1
  tick(dt, P) { for (const q of this.anak) q.tick(dt, this.layar.kini); this.tabur.tick(dt); this.bongkah.tick(dt); this.cincin.tick(dt); this.layar.tick(dt, P); }
  habis() { for (const q of this.anak) q.habis?.(); this.tabur.habis(); this.bongkah.habis(); this.cincin.habis(); this.layar.habis(); }
}
