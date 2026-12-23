// Time of day, weather, sky dome, clouds, stars and the volcano skyline.
import { DEV } from './device.js';
import { T, U, V3, L_BACK, FRAG_LIB, clamp, lerp, smooth, rng } from './gfx.js';
import { Clouds } from './clouds.js';

// Keyed by sun elevation in degrees. Colours are scene-linear.
const K = [
  //  elev  zenith               mid                  haze                 haze at sun          sun                 amb up               amb side             amb down             density expo
  // deep in the night the haze over the town glows from below: sodium lamps, shop fronts, a thousand windows
  [-14, [.0052, .0070, .0145], [.0135, .0128, .0185], [.0520, .0385, .0300], [.054, .040, .031], [.034, .050, .088], [.026, .025, .034], [.030, .026, .026], [.021, .0165, .0135], .0014, 2.55],
  [-7, [.008, .016, .050], [.028, .034, .078], [.092, .066, .076], [.18, .092, .070], [0, 0, 0], [.034, .042, .080], [.042, .037, .053], [.021, .018, .018], .0013, 2.2],
  [-2.5, [.026, .052, .16], [.092, .105, .22], [.30, .17, .18], [.86, .32, .13], [.05, .016, 0], [.080, .105, .20], [.112, .092, .125], [.034, .030, .034], .0013, 1.75],
  [2, [.048, .092, .26], [.165, .19, .33], [.48, .30, .23], [1.65, .66, .21], [1.70, .56, .135], [.140, .185, .33], [.20, .165, .185], [.085, .058, .044], .0011, 1.38],
  [8, [.125, .235, .54], [.31, .420, .68], [.70, .56, .46], [1.50, .92, .48], [2.55, 1.42, .60], [.310, .385, .55], [.390, .355, .37], [.260, .190, .130], .0012, 1.24],
  [20, [.285, .420, .72], [.520, .640, .86], [.880, .890, .90], [1.36, 1.20, 1.00], [2.45, 1.92, 1.32], [.480, .560, .70], [.500, .500, .55], [.360, .290, .215], .0013, 1.13],
  [45, [.350, .510, .84], [.610, .760, 1.00], [1.020, 1.055, 1.09], [1.38, 1.33, 1.25], [2.35, 2.08, 1.70], [.610, .680, .79], [.580, .600, .65], [.420, .355, .275], .0013, 1.06],
  [80, [.370, .525, .85], [.630, .775, 1.01], [1.040, 1.070, 1.10], [1.36, 1.34, 1.28], [2.35, 2.15, 1.82], [.630, .700, .80], [.600, .620, .67], [.440, .380, .295], .0013, 1.04],
];
const N = K[0].length;
const mixK = e => {
  let i = 0; while (i < K.length - 2 && e > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], t = clamp((e - a[0]) / (b[0] - a[0]), 0, 1), o = [];
  for (let k = 1; k < N; k++) o.push(Array.isArray(a[k]) ? a[k].map((x, j) => lerp(x, b[k][j], t)) : lerp(a[k], b[k], t));
  return o;
};
const lum = a => a[0] * .3 + a[1] * .59 + a[2] * .11;
const grey = (a, k, tint = [1, 1, 1]) => { const l = lum(a); return a.map((x, i) => lerp(x, l * tint[i], k)); };

const LAT = -.10996, DECL = (d => -.4091 * Math.cos(2 * Math.PI * ((d - new Date(d.getFullYear(), 0, 0)) / 864e5 + 10) / 365.25))(new Date());
export class Sky {
  constructor(gfx, clouds, awan) {
    this.g = gfx; this.sun = V3(); this.elev = 20; this.expo = 1; this.night = 0;
    const geo = new T.BufferGeometry(); // a cube seen from inside
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3, 5, 4, 7, 5, 7, 6, 4, 0, 3, 4, 3, 7, 1, 5, 6, 1, 6, 2, 3, 2, 6, 3, 6, 7, 4, 5, 1, 4, 1, 0]);
    this.u = { ...U, tCl: { value: clouds }, uCl: { value: new T.Vector4(.5, .3, 0, 0) }, uClC: { value: V3(1, 1, 1) }, uClD: { value: V3(.6, .65, .7) }, uStar: { value: 0 }, uDisc: { value: V3() }, uFlash: { value: 0 } };
    this.dome = new T.Mesh(geo, new T.ShaderMaterial({
      side: T.DoubleSide, depthWrite: false, depthTest: true, uniforms: this.u,
      vertexShader: 'varying vec3 vD; varying vec3 vW,vS0,vS1; void main(){ vD=position; vW=position; vS0=vec3(0.); vS1=vec3(0.); mat4 m=viewMatrix; m[3]=vec4(0.,0.,0.,1.); vec4 p=projectionMatrix*m*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: FRAG_LIB + /* glsl */`
        varying vec3 vD; uniform sampler2D tCl; uniform vec4 uCl; uniform vec3 uClC,uClD,uDisc; uniform float uStar,uFlash;
        void main(){
          vec3 d=normalize(vD); vec3 c=skyGrad(d); float s=max(dot(d,uSunDir),0.); float y=max(d.y,0.);
          if(uStar>.01&&d.y>.02){ vec3 q=d*170.; vec3 id=floor(q); float h=hash(id.xy+id.z*17.3); vec3 f=fract(q)-.5; float st=smoothstep(.22,.0,length(f))*step(.9905,h); c+=st*uStar*(.35+.65*fract(h*91.7))*smoothstep(.02,.35,d.y)*vec3(.85,.92,1.)*.55; }
          // high thin cloud, then broken cumulus
          float k=1./(y+.16); vec2 uv=d.xz*k; float fade=smoothstep(.015,.20,d.y);
          float ci=texture2D(tCl,uv*vec2(.055,.085)+uTime*.00025).g*.62+texture2D(tCl,uv*vec2(.16,.21)-uTime*.0004).g*.38;
          ci=smoothstep(.50,.86,ci)*uCl.x; c=mix(c,uClC*.94,ci*fade*.55);
          vec2 cu=uv*.085+vec2(uTime*.0007,0.); float n=texture2D(tCl,cu).r*.60+texture2D(tCl,cu*2.7+.31).r*.27+texture2D(tCl,cu*7.3).r*.13; float t0=1.02-uCl.y*.72; float a=smoothstep(t0,t0+.20,n);
          if(a>.001){ float n2=texture2D(tCl,cu+uSunDir.xz*.012*k*.35).r*.60+texture2D(tCl,(cu+uSunDir.xz*.01)*2.7+.31).r*.27+.065; float li=clamp(.62+(n-n2)*3.4,0.,1.); vec3 cc=mix(uClD,uClC,li)+uClC*pow(s,10.)*.35; cc=mix(cc,horizon(d),smoothstep(.34,.0,d.y)*.85); c=mix(c,cc,a*fade*min(1.,.35+uCl.y)); }
          float disc=smoothstep(.99985,.99997,s); c+=uDisc*(disc*(1.-a*.9)+.012*pow(s,900.)+.0022*pow(s,90.));
          c+=uFlash*vec3(.5,.55,.7)*(1.-y*.5);
          gl_FragColor=vec4(c,1.);
        }`
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 50; this.dome.layers.enable(L_BACK); gfx.scene.add(this.dome);
    this.skyline(); this.heaps = awan && new Clouds(gfx, ...awan);
  }

  // Two layers of far hills with one proper stratovolcano on the south side
  skyline() {
    const r = rng(77), seg = 720, mk = (rad, f, tone) => {
      const p = [], ix = [], a = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, h = f(t); p.push(Math.sin(t) * rad, -60, -Math.cos(t) * rad, Math.sin(t) * rad, h, -Math.cos(t) * rad); a.push(0, h); if (i < seg) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aH', new T.Float32BufferAttribute(a, 1)); g.setIndex(ix);
      const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, uTone: { value: tone }, uRise: this.rise ??= { value: 1 } }, vertexShader: 'attribute float aH; uniform float uRise; varying float vH; varying vec3 vD,vW,vS0,vS1; void main(){ vec3 q=position; q.y=mix(q.y,q.y*uRise,step(0.,q.y)); vD=q; vW=q; vS0=vec3(0.); vS1=vec3(0.); vH=aH; mat4 m=viewMatrix; m[3]=vec4(0.,0.,0.,1.); vec4 p=projectionMatrix*m*vec4(q,1.); gl_Position=vec4(p.xy,p.w*.99995,p.w); }',
        fragmentShader: FRAG_LIB + 'varying float vH; varying vec3 vD; uniform float uTone; void main(){ vec3 d=normalize(vD); vec3 h=horizon(d); vec3 c=mix(vec3(.10,.15,.17)*(uAmbU*1.1+uSunCol*.05),h,uTone); c=mix(h,c,smoothstep(0.,130.,vH)); gl_FragColor=vec4(c,1.); }' }));
      m.frustumCulled = false; m.renderOrder = 49; m.layers.enable(L_BACK); this.g.scene.add(m); return m;
    };
    const ph = Array.from({ length: 12 }, () => r() * 6.28);
    const hills = (t, k) => { let h = 0; for (let i = 0; i < 6; i++) h += Math.sin(t * (3 + i * 3.7 + k) + ph[i]) / (i + 1.6); return h; };
    const cone = (t, c, w, h) => { let d = Math.abs(((t - c + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / w; if (d > 1.6) return 0; d = Math.max(d, .045); return h * (Math.pow(Math.max(0, 1 - d / 1.6), 2.1) * 1.18) * (1 + .03 * Math.sin(t * 160)); };
    const crag = (t, c, w, h) => { const d = (t - c) / w; if (Math.abs(d) > 1.5) return 0; let k = 0; for (let i = 0; i < 9; i++) { const x = (i / 8 - .5) * 1.7, a = .35 + .65 * Math.abs(Math.sin(i * 2.4 + 1)); k = Math.max(k, a * Math.max(0, 1 - Math.abs(d - x) / .30)); } return h * k * (1 - Math.pow(Math.abs(d) / 1.5, 2)) + h * .25 * Math.max(0, 1 - Math.abs(d) / 1.5); };
    const south = t => smooth(-.35, .55, Math.sin(t)); // the volcanic spine of Java lies to the right when riding east
    this.hillsFar = mk(3000, t => 14 + south(t) * (70 + hills(t, 0) * 34) + cone(t, .62, .30, 330) + cone(t, 1.45, .36, 270) + cone(t, 2.5, .34, 360) + crag(t, .30, .16, 190), .80);
    this.hillsNear = mk(2400, t => -5 + south(t) * (30 + hills(t, 2) * 22) + Math.max(0, hills(t, 5)) * 8, .62);
    // the last trees before the haze: closes the gap between flat fields and sky
    { const n = DEV.safe ? 1000 : 2200, p = [], a = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, u = i / n; const h = 15 + 5.5 * Math.sin(u * 6.283 * 37 + 1) * Math.sin(u * 6.283 * 11) + 4.2 * Math.abs(Math.sin(u * 6.283 * 171)) + 3.4 * Math.abs(Math.sin(u * 6.283 * 263 + 2)) + r() * 1.8; p.push(Math.sin(t) * 900, -20, -Math.cos(t) * 900, Math.sin(t) * 900, h, -Math.cos(t) * 900); a.push(-20, h, h, h); if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aH', new T.Float32BufferAttribute(a, 2)); g.setIndex(ix); this.beltU = { ...U, uSide: { value: new T.Vector4(1, 0, 0, 1) } };
      const m = this.belt = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: this.beltU, vertexShader: 'attribute vec2 aH; varying vec2 vH; varying vec3 vD,vW,vS0,vS1; void main(){ vD=position; vW=position; vS0=vec3(0.); vS1=vec3(0.); vH=aH; mat4 m=viewMatrix; m[3]=vec4(0.,0.,0.,1.); vec4 p=projectionMatrix*m*vec4(position,1.); gl_Position=vec4(p.xy,p.w*.99990,p.w); }',
        fragmentShader: FRAG_LIB + 'varying vec2 vH; varying vec3 vD; uniform vec4 uSide; uniform sampler2D tMacro; void main(){ vec3 d=normalize(vD); if(uSide.z>.4&&d.x*uSide.x+d.z*uSide.y<.12) discard; float a=atan(d.x,d.z); vec3 n=texture2D(tMacro,vec2(a*7.,vH.x*.035)).rgb; float top=clamp(vH.x/max(vH.y,1.),0.,1.); vec3 c=mix(vec3(.030,.044,.014),vec3(.085,.115,.030),smoothstep(.25,1.,top+(n.r-.5)*.9)); c*=uAmbU*1.05+uSunCol*(.16+.30*pow(max(dot(normalize(vec3(-d.x,.6,-d.z)),uSunDir),0.),1.))*smoothstep(.2,1.,top); gl_FragColor=vec4(fog(c,d,430.),1.); }' }));
      m.frustumCulled = false; m.renderOrder = 48; m.layers.enable(L_BACK); this.g.scene.add(m); }
  }
  // the sea keeps its open horizon. th: heading, sea: 0..1
  shore(th, sea) { this.beltU.uSide.value.set(Math.cos(th), Math.sin(th), sea, 1); }

  // hour 0..24, rain 0..1, cloud 0..1
  set(hour, rain = 0, cloud = .25) {
    // where the sun really stands over BSD (6.3 degrees south) at this hour on today's date. x points east, z south
    const a = (hour - 11.87) * .2618, S = this.sun.set(-Math.cos(DECL) * Math.sin(a), Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(a), Math.sin(LAT) * Math.cos(DECL) * Math.cos(a) - Math.cos(LAT) * Math.sin(DECL)).normalize();
    const e = this.elev = Math.asin(S.y) * 57.2958, k = mixK(e), [zen, mid, fog, fogs, sun, au, ah, ad, den, ex] = k;
    const night = this.night = smooth(1.5, -5, e); let dir = S;
    if (e < -5.5) dir = V3(-.42, .62, -.66).normalize(); // moonlight takes over
    const w = rain * .92 + cloud * .10, tint = night > .5 ? [1, 1, 1.05] : [.95, 1, 1.06], dim = 1 - rain * .42;
    const set = (u, a, m = 1) => u.value.set(a[0] * m, a[1] * m, a[2] * m);
    U.uSunDir.value.copy(dir);
    set(U.uZen, grey(zen, w, tint), 1 + rain * (night > .5 ? .2 : .10)); set(U.uMid, grey(mid, w, tint), 1 - rain * .50); set(U.uFogC, grey(fog, w * .9, tint), dim); set(U.uFogS, grey(rain > .01 ? fog.map((x, i) => lerp(fogs[i], x, rain)) : fogs, w * .9, tint), dim);
    set(U.uSunCol, sun, (1 - rain * .94) * (1 - cloud * .12) * (e < -5.5 ? smooth(-5.5, -10, e) : 1));
    set(U.uAmbU, grey(au, w, tint), 1 - rain * .12); set(U.uAmbH, grey(ah, w, tint), 1 - rain * .12); set(U.uAmbD, ad, 1 - rain * .35); set(U.uGnd, ad, .62);
    set(U.uAmbS, fogs, .12 * (1 - rain)); U.uFogP.value.set(den * (1 + rain * 2.1) * (this.g.q.plain ? 1.5 : 1), 0, lerp(7, 3.2, smooth(14, 0, e)), 1);
    U.uNight.value = Math.max(night, rain * .25); { const h = hour < 12 ? hour + 24 : hour; U.uLarut.value = lerp(.46, .90, smooth(20.4, 24.6, h)) - .22 * smooth(27.8, 29.6, h); } /* how many have put the light out and gone to bed */ this.expo = ex * (1 + rain * .16);
    const u = this.u; set(u.uClC, sun, .235 * (1 - rain * .68)); u.uClC.value.add(V3(fog[0], fog[1], fog[2]).multiplyScalar(.45 * (1 - rain * .5))); set(u.uClD, grey(mid, .5 + rain * .42, tint), .92 * (1 - rain * .50)); u.uCl.value.set(clamp(.25 + cloud * 1.6, 0, .8) * (1 - rain), cloud + rain * 1.32, 0, 0);
    this.heaps?.set(hour, rain, cloud); u.uStar.value = smooth(-5, -12, e) * (1 - rain) * (1 - cloud * .5); set(u.uDisc, e < -5.5 ? [.9, 1, 1.15] : sun, (e < -5.5 ? 1.1 : 8) * (1 - rain) * (e < -5.5 ? 1 : smooth(-3.2, -.5, e)));
    this.g.post.uExpo.value = this.expo; { const P = this.g.post, d = smooth(-1, 12, e), low = smooth(-6, 1, e) * smooth(24, 5, e) * (1 - rain); P.uSat.value = lerp(1.04, 1.05, d) - rain * .10; P.uCon.value = lerp(.10, .20, d); P.uCool.value.set(lerp(-.004, -.012, d), lerp(.000, .002, d), lerp(.012, .016, d)); P.uWarm.value.set(.008 + .040 * low, .004 + .009 * low, -.006 - .040 * low); P.uLift.value = .008; this.g.glow = lerp(.085, .045, d); }
  }
}
