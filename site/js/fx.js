// Rain streaks around the visor.
import { T, U, V3, FRAG_LIB } from './gfx.js';

export class Rain {
  constructor(gfx) {
    const N = 900, p = new Float32Array(N * 12), e = new Float32Array(N * 8), ix = []; for (let i = 0; i < N; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); for (let k = 0; k < 4; k++) { p.set([a, b, c], (i * 4 + k) * 3); e.set([k & 1 ? 1 : -1, k >> 1], (i * 4 + k) * 2); } ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aE', new T.BufferAttribute(e, 2)); g.setIndex(ix); this.u = { ...U, uOff: { value: V3() }, uVel: { value: V3() }, uAmt: { value: 0 } };
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: this.u, vertexShader: 'attribute vec2 aE; uniform vec3 uOff,uVel; varying vec2 vE; varying vec3 vW,vS0,vS1; varying float vD; void main(){ vec3 B=vec3(18.,11.,18.); vec3 q=fract(position+uOff/B)*B-B*.5+vec3(0.,1.5,0.); vec3 w=q+cameraPosition; vec3 st=uVel*.022; vec3 s=normalize(cross(st,q)); w+=st*aE.y+s*aE.x*.0042*(1.+length(q)*.16); vE=aE; vD=length(q); vW=w; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: FRAG_LIB + 'varying vec2 vE; varying float vD; uniform float uAmt; void main(){ float a=(1.-abs(vE.x))*smoothstep(.0,.2,vE.y)*smoothstep(1.,.6,vE.y)*uAmt*.62*smoothstep(.6,2.2,vD)*smoothstep(10.,5.,vD); vec3 c=uAmbU*1.5+lampLight(vec3(0.,1.,0.))*.5; gl_FragColor=vec4(c*a,a); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 70; this.mesh.visible = false; gfx.scene.add(this.mesh); this.off = V3();
  }
  update(dt, amt, vel) { this.mesh.visible = amt > .02; if (!this.mesh.visible) return; const v = this.u.uVel.value.set(1.2 - vel.x, -9, .6 - vel.z); this.off.addScaledVector(v, dt); this.off.x %= 1800; this.off.y %= 1100; this.off.z %= 1800; this.u.uOff.value.copy(this.off); this.u.uAmt.value = amt; }
}

// Air rushing past: dust and midges drawn out into streaks, and now and then a handful of leaves torn off by a gust.
export class Wind {
  constructor(gfx) {
    const N = 300, LEAF = 26, p = new Float32Array(N * 12), e = new Float32Array(N * 16), ix = []; for (let i = 0; i < N; i++) { const a = Math.random(), b = Math.random(), c = Math.random(), kind = i < LEAF ? 1 : 0, sd = Math.random(); for (let k = 0; k < 4; k++) { p.set([a, b, c], (i * 4 + k) * 3); e.set([k & 1 ? 1 : -1, k >> 1, kind, sd], (i * 4 + k) * 4); } ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aE', new T.BufferAttribute(e, 4)); g.setIndex(ix); this.u = { ...U, uOff: { value: V3() }, uVel: { value: V3() }, uAmt: { value: 0 }, uLeaf: { value: 0 } };
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: this.u,
      vertexShader: 'attribute vec4 aE; uniform vec3 uOff,uVel; uniform float uTime; varying vec4 vE; varying vec3 vW,vS0,vS1; varying float vD; void main(){ vec3 B=vec3(11.,4.2,15.); vec3 q=fract(position+uOff/B)*B-B*.5+vec3(0.,.55,0.); vE=aE; float l=length(q); vD=l; vec3 w; if(aE.z<.5){ w=q+cameraPosition; vec3 st=uVel*(.020+.018*aE.w); vec3 s=normalize(cross(st,q)); w+=st*aE.y+s*aE.x*.0027*(.7+l*.30)*(.5+aE.w); } else { float t=uTime*(5.+aE.w*7.)+aE.w*40.; vec2 c=vec2(aE.x,aE.y*2.-1.); vec3 a=vec3(cos(t),sin(t*.7),sin(t)),b=normalize(cross(a,vec3(.3,1.,.2))); w=q+cameraPosition+vec3(sin(t*.31),cos(t*.23)*.5,cos(t*.27))*.22+(normalize(a)*c.x*.030+b*c.y*.045)*(.7+aE.w*.7)+uVel*.010*(c.y*.5+.5); } vW=w; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: FRAG_LIB + 'varying vec4 vE; varying float vD; uniform float uAmt,uLeaf; void main(){ if(vE.z<.5){ float a=(1.-abs(vE.x))*smoothstep(.0,.25,vE.y)*smoothstep(1.,.55,vE.y)*uAmt*(.30+.30*vE.w)*smoothstep(.55,1.5,vD)*smoothstep(7.4,3.8,vD); vec3 c=uAmbU*1.35+uAmbH*.4+uSunCol*.10+lampLight(vec3(0.,1.,0.))*.4; gl_FragColor=vec4(c*a,a); } else { vec2 q=vec2(vE.x,vE.y*2.-1.); float a=step(abs(q.x),1.-q.y*q.y)*uLeaf*smoothstep(.5,1.1,vD)*smoothstep(7.4,5.,vD); if(a<.02) discard; vec3 k=mix(vec3(.16,.20,.045),mix(vec3(.34,.20,.05),vec3(.20,.10,.04),fract(vE.w*7.)),step(.4,vE.w)); vec3 c=k*(uAmbU*.9+uSunCol*.35); gl_FragColor=vec4(c*a,a); } }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 71; this.mesh.visible = false; gfx.scene.add(this.mesh); this.off = V3(); this.leaf = 0;
  }
  // amt 0..1 how hard it rushes, side: sideways gust in m/s, vel: the rider's own movement
  update(dt, amt, side, vel, right) {
    this.leaf = Math.max(0, Math.min(1, this.leaf + (Math.abs(side) > 1.5 ? 2.2 : -.7) * dt)); this.mesh.visible = amt > .02 || this.leaf > .02; const v = this.u.uVel.value.set(right.x * side - vel.x, -.15, right.z * side - vel.z); this.off.addScaledVector(v, dt); this.off.x %= 1100; this.off.y %= 420; this.off.z %= 1500; if (!this.mesh.visible) return; this.u.uOff.value.copy(this.off); this.u.uAmt.value = amt; this.u.uLeaf.value = this.leaf;
  }
}
