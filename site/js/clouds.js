// Heaped clouds. Eight of them were worked out as volumes of droplets and pictured with light from six sides (tools/clouds); here they stand in rows
// on one level floor a kilometre up, smaller and hazier towards the horizon, and are lit by wherever the sun really is.
import { DEV } from './device.js';
import { T, U, V3, L_BACK, FRAG_LIB, rng, clamp, smooth } from './gfx.js';

const FLOOR = 1.0, SIDE = 13; // km: height of the floor, and half the square that drifts by overhead
const SHAPE = [[0.901, 0.336], [0.823, 0.573], [1.138, 0.232], [1.068, 0.385], [1.004, 0.381], [0.808, 0.545], [0.683, 0.265], [1.062, 0.266]]; // width and height of each picture

export class Clouds {
  constructor(gfx, lit, back, shape = SHAPE) {
    const r = rng(4021), P = [], E = [], Q = [], I = [], L = [], n = 11, cell = 2 * SIDE / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (r() < .28) continue; const x = -SIDE + (i + .15 + .7 * r()) * cell, z = -SIDE + (j + .15 + .7 * r()) * cell, big = r(); const k = big < .16 ? [1, 5][Math.floor(r() * 2)] : big < .55 ? [0, 3, 4][Math.floor(r() * 3)] : [2, 6, 7][Math.floor(r() * 3)]; L.push({ x, z, k, w: (big < .16 ? 2.0 : big < .55 ? 1.7 : 1.25) * (.7 + .7 * r()), h: .86 + .3 * r(), f: r() < .5 ? -1 : 1, s: r(), up: r() * .10 }); }
    L.sort((a, b) => b.x * b.x + b.z * b.z - a.x * a.x - a.z * a.z); if (DEV.safe) L.splice(0, L.length, ...L.filter((_, i) => i % 5 < 3));
    L.forEach((c, i) => { const [w, h] = shape[c.k]; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(c.x, FLOOR + c.up, c.z); E.push(a, b, c.w * w, c.w * h * c.h); Q.push(c.k % 4 / 4, (c.k >> 2) / 2, c.f, c.s); } const k = i * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(E, 4)); g.setAttribute('aK', new T.Float32BufferAttribute(Q, 4)); g.setIndex(I);
    this.u = { ...U, tA: { value: lit }, tB: { value: back }, uMuch: { value: new T.Vector4(.5, 1, 0, 0) }, uWind: { value: new T.Vector2() } };
    const m = this.mesh = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, uniforms: this.u,
      vertexShader: /* glsl */`
        attribute vec4 aE,aK; uniform vec4 uMuch; uniform vec2 uWind; uniform vec3 uSunDir; varying vec2 vT; varying vec3 vD,vL,vW,vS0,vS1; varying vec3 vK;
        void main(){ vec2 q=mod(position.xz+uWind+${SIDE.toFixed(1)},${(2 * SIDE).toFixed(1)})-${SIDE.toFixed(1)}; float d=length(q); vec2 f=q/max(d,.01); vec3 r=vec3(-f.y,0.,f.x);
          float grow=mix(.62,1.12,uMuch.x), show=smoothstep(aK.w*.92,aK.w*.92+.16,uMuch.x+.08); vec3 p=vec3(q.x,position.y,q.y)+r*(aE.x*aE.z*.5*grow)+vec3(0.,aE.y*aE.w*grow,0.);
          vT=aK.xy+vec2((aK.z*aE.x*.5+.5)*.25,(1.-aE.y)*.5); vL=vec3(dot(uSunDir,r)*aK.z,uSunDir.y,-(uSunDir.x*f.x+uSunDir.z*f.y)); vK=vec3(d,show*smoothstep(1.7,2.5,d)*smoothstep(12.9,10.5,d),aE.y);
          vD=p; vW=p; vS0=vec3(0.); vS1=vec3(0.); mat4 m=viewMatrix; m[3]=vec4(0.,0.,0.,1.); vec4 c=projectionMatrix*m*vec4(p*100.,1.); gl_Position=vec4(c.xy,c.w*.99998,c.w); if(show<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: FRAG_LIB + /* glsl */`
        uniform sampler2D tA,tB; uniform vec4 uMuch; varying vec2 vT; varying vec3 vD,vL,vK;
        void main(){ vec4 a=texture2D(tA,vT); float al=a.a*vK.y*uMuch.y; if(al<.004) discard; vec3 b=texture2D(tB,vT).rgb; a.rgb*=a.rgb; b*=b;
          vec3 p=max(vL,0.),n=max(-vL,0.); p*=p; n*=n; float s=p.x*a.r+n.x*a.g+p.y*a.b+n.y*b.r+p.z*b.g+n.z*b.b;
          vec3 d=normalize(vD); float h=max(dot(d,uSunDir),0.),h4=h*h*h*h;
          vec3 c=uSunCol*(s*.92+b.b*(1.1*h4*h4+3.2*pow(h,60.))+(1.-a.a)*h4*h4*.30);
          c+=mix(uMid,uZen,.45)*(a.b*.62+b.g*.16)+horizon(d)*(b.g*.30+.10*(a.r+a.g))+uGnd*b.r*.55;
          float far=1.-exp(-vK.x*uMuch.z); c=mix(c,horizon(d),far); al*=1.-smoothstep(.62,.93,far);
          gl_FragColor=vec4(c,al); }`
    })); m.frustumCulled = false; m.renderOrder = 51; m.layers.enable(L_BACK); gfx.scene.add(m);
  }
  // hour, rain and cloud 0..1. Few and small in the morning, heaped up by the afternoon, melting away in the evening
  set(hour, rain, cloud) { this.u.uWind.value.set(hour * 1.6, hour * .6); const day = .26 + .52 * smooth(7.5, 12.5, hour) - .26 * smooth(15.5, 18.8, hour); this.u.uMuch.value.set(clamp(day + cloud, 0, 1), 1 - smooth(.15, .7, rain), .085 + .25 * rain, 0); this.mesh.visible = rain < .7; }
}
