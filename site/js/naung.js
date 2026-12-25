// What a body does to its own light. Ten fat sticks along his bones: every corner of him looks along the sun and asks whether one of them is in the way, and round about how much of the sky they take from it. No shadow
// map, nothing to draw twice; it is worked out per corner, so it also works where nothing else casts a shadow
const J = { hip: 0, sp0: 1, sp2: 3, neck: 4, head: 5, armL: 7, foreL: 8, handL: 9, upL: 10, legL: 11, footL: 12, armR: 15, foreR: 16, handR: 17, upR: 18, legR: 19, footR: 20 };
const RUAS = [[J.head, J.head, .118, .10], [J.hip, J.sp2, .150, .06], [J.armL, J.foreL, .056], [J.foreL, J.handL, .046], [J.armR, J.foreR, .056], [J.foreR, J.handR, .046], [J.upL, J.legL, .086], [J.legL, J.footL, .062], [J.upR, J.legR, .086], [J.legR, J.footR, .062]];
export const NR = RUAS.length;
// v: his bones as rows, rest: where the joints stand in the mould; o: [ax, ay, az, r, bx, by, bz, 0] each
export function ruas(v, rest, o, tebal = 1) {
  for (let i = 0; i < NR; i++) { const [a, b, r, naik] = RUAS[i], p = (j, q, dy) => { const k = j * 12, R = rest[j], x = R.x, y = R.y + dy, z = R.z; o[q] = v[k] * x + v[k + 1] * y + v[k + 2] * z + v[k + 3]; o[q + 1] = v[k + 4] * x + v[k + 5] * y + v[k + 6] * z + v[k + 7]; o[q + 2] = v[k + 8] * x + v[k + 9] * y + v[k + 10] * z + v[k + 11]; }; p(a, i * 8, i ? 0 : .07); p(b, i * 8 + 4, naik ? (i ? naik : .11) : 0); o[i * 8 + 3] = r * (i && i < 2 ? tebal : 1); } return o;
}
export const NAUNGV = /* glsl */`
uniform vec3 uSunDir; uniform vec4 uKp[${NR * 2}]; varying vec4 vB;
vec2 naung_(vec3 p,vec3 n,vec3 L){ float s=1.,a=1.; vec3 o=p+n*.012; for(int i=0;i<${NR};i++){ vec4 A=uKp[i*2]; vec3 ab=uKp[i*2+1].xyz-A.xyz,w=o-A.xyz; float r=A.w,c=max(dot(ab,ab),1e-5),t=clamp(dot(w,ab)/c,0.,1.); vec3 d=A.xyz+ab*t-o; float l2=max(dot(d,d),1e-5),l=sqrt(l2);
  a*=1.-.80*clamp(dot(n,d)/l+.10,0.,1.)*min(1.,r*r*1.35/l2);
  float b=dot(L,ab),e=dot(ab,w),q=dot(L,w),u=clamp((e-b*q)/max(c-b*b,1e-5),0.,1.),k=max(b*u-q,0.); u=clamp((e+b*k)/c,0.,1.); float g=length(w+L*k-ab*u); s*=1.-smoothstep(r*1.12,r*.50,g)*smoothstep(r*.55,r*1.5,k); }
  return vec2(s,a); }`;
// the light somebody puts behind him so that he stands out, from above and from the side away from the sun; a little red where light goes through skin; and cloth, which is brighter where one looks along it
export const NAUNGF = /* glsl */`
varying vec4 vB; uniform vec4 uTk;
vec3 tokoh_(vec3 alb,vec3 N,vec3 Vd,float ro,float ao,float sh){ vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),F=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); float s=dot(uSunDir,R)>0.?-1.:1.,nv=max(dot(N,Vd),0.),nl=dot(N,uSunDir);
  vec3 B=normalize(F*.80+R*s*.62+vec3(0.,.55,0.)); float f=pow(1.-nv,2.4)*smoothstep(-.10,.60,dot(N,B))*(.25+.75*ao); vec3 la=ambient(B); vec3 o=la*(alb*.9+.085)*f*2.1*uTk.x;
  o+=la*alb*pow(1.-nv,3.)*.45*ao*(1.-vB.z);
  vec3 K=normalize(F*-.45-R*s*.80+vec3(0.,.62,0.)),H=normalize(K+Vd); float kl=max(dot(N,K),0.),nh=max(dot(N,H),0.),a=max(ro*ro,.11),a2=a*a,d=nh*nh*(a2-1.)+1.; vec3 lk=(ambient(K)*.55+uAmbS*.3)*uTk.y*(.35+.65*ao)*(1.-.55*sh*max(nl,0.)); o+=lk*(alb*kl*.62+kl*min(.04*a2/(d*d*max(.1,dot(K,H)*dot(K,H))*(ro*4.+2.)),3.)*3.); // and a soft one from in front, the other side: in the shade it shows what he is made of
  if(vB.z>.5) o+=alb*uSunCol*sh*vec3(.42,.10,.045)*smoothstep(-.42,.10,nl)*smoothstep(.55,.05,nl)*.55;
  return o; }`;

// ---- how far he is folded up at every joint, from nothing (as he was made) to one (down in the crouch his clothes were fitted in). lk: for a few joints which way and how far they turn in that crouch
const LS = [[J.armL, 3], [J.foreL, J.armL], [J.upL, 0], [J.legL, J.upL], [J.armR, 3], [J.foreR, J.armR], [J.upR, 0], [J.legR, J.upR]], putarRel = (v, a, b, o) => { const A = a * 12, B = b * 12, r = (i, j) => v[A + i] * v[B + j] + v[A + 4 + i] * v[B + 4 + j] + v[A + 8 + i] * v[B + 8 + j], c = Math.max(-1, Math.min(1, (r(0, 0) + r(1, 1) + r(2, 2) - 1) / 2)), t = Math.acos(c), k = t > 1e-3 ? t / (2 * Math.sin(Math.min(t, 3.1)) + 1e-6) : .5; o[0] = (r(2, 1) - r(1, 2)) * k; o[1] = (r(0, 2) - r(2, 0)) * k; o[2] = (r(1, 0) - r(0, 1)) * k; return o; }, W3 = [0, 0, 0], X8 = new Float32Array(8);
export const LK = LS;
export function lipatan(v, lk, o) { for (let i = 0; i < 8; i++) { const [a, p] = LS[i], q = lk[i], w = putarRel(v, p, a, W3); X8[i] = Math.max(0, Math.min(1, (w[0] * q[0] + w[1] * q[1] + w[2] * q[2]) / (q[0] * q[0] + q[1] * q[1] + q[2] * q[2]))); } const [sl, el, hl, kl, sr, er, hr, kr] = X8, h = Math.max(hl, hr) * .4 + (hl + hr) * .3, bh = Math.max((sl + sr) / 2, h * .5), u = Math.max(0, Math.min(1, (h - .35) / .65)), hh = u * u * (3 - 2 * u); // a jacket only gives way once the thighs come up against it
  o[0] = hh; o[1] = hh; o[2] = hh * .8 + bh * .2; o[3] = bh; o[4] = o[5] = 0; o[6] = Math.max(sl, el * .5); o[7] = Math.max(sl * .8, el); o[8] = o[9] = el; o[10] = Math.max(hl, kl * .75); o[11] = o[12] = o[13] = kl; o[14] = Math.max(sr, er * .5); o[15] = Math.max(sr * .8, er); o[16] = o[17] = er; o[18] = Math.max(hr, kr * .75); o[19] = o[20] = o[21] = kr; return o; }
