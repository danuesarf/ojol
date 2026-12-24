// Ties the shift together: clock, weather, controls in, picture and sound out.
import { DEV } from './device.js';
import { T, Gfx, U, V3, L_COCKPIT, clamp, lerp, damp, smooth } from './gfx.js';
import { Sky } from './sky.js';
import { Kit } from './kit.js';
import { City } from './city.js';
import { Signals } from './signals.js';
import { Traffic, SIDE } from './traffic.js';
import { Rider } from './rider.js';
import { Cockpit } from './cockpit.js';
import { Rain, Wind } from './fx.js';
import { wrap } from './net.js';
import { clock, hourAt, rainAt } from './clock.js';
import { putarJarum } from './bundaran.js';
import { NIL } from './cepat.js';

const HALT = { steer: 0, gas: 0, brake: 1 }; // he wants to get off: first the bike has to stand

// from kindest to richest. taa: edges smoothed over time, ao: contact shadows, ssr: wet streets that mirror, rays: beams of sun, sh2: shadows far off
const TIERS = [
  { plain: 1, dpr: 1, sharp: 0, msaa: 0, blur: 6, reach: -.45, cars: .55 },
  { dpr: .85, taa: 1, sharp: .55, msaa: 0, sh0: 1024, sh1: 1024, blur: 6, bloom: true, mirW: 256, mirEvery: 4, farEvery: 2, reach: 0, cars: .62 },
  { dpr: 1.1, taa: 1, ao: 8, rays: 1, sharp: .5, msaa: 0, sh0: 1024, sh1: 1536, sh2: 0, blur: 6, bloom: true, mirW: 256, mirEvery: 3, farEvery: 2, reach: .3, cars: .75 },
  { dpr: 1.35, taa: 1, ao: 8, ssr: 1, rays: 1, sharp: .45, msaa: 0, sh0: 1024, sh1: 2048, sh2: 0, blur: 8, bloom: true, mirW: 384, mirEvery: 2, farEvery: 1, reach: .7, cars: .9 },
  { dpr: 1.7, taa: 1, ao: 12, ssr: 1, rays: 1, sharp: .4, msaa: 0, sh0: 2048, sh1: 2048, sh2: 0, blur: 10, bloom: true, mirW: 512, mirEvery: 2, farEvery: 1, reach: 1, cars: 1 },
  { dpr: 2.0, taa: 1, ao: 12, ssr: 1, rays: 1, sharp: .35, msaa: 0, sh0: 2048, sh1: 3072, sh2: 0, blur: 14, bloom: true, mirW: 512, mirEvery: 1, farEvery: 1, reach: 1, cars: 1 },
];
// a phone that is not an Android one: the plain picture gets properly smoothed edges, which costs those chips next to nothing
const POCKET = [{ plain: 1, dpr: 1.6, sharp: 0, msaa: 4, blur: 6, reach: -.45, cars: .55 }, { ...TIERS[1], dpr: 1.05 }, ...TIERS.slice(2)];
// on Android: nothing its drivers are known to trip over. The first two are the plain picture: one pass, no shadow maps
const PHONE = [
  { plain: 1, dpr: .85, sharp: 0, msaa: 0, blur: 6, reach: -.75, cars: .42 },
  { plain: 1, dpr: 1.15, sharp: 0, msaa: 0, blur: 6, reach: -.45, cars: .6 },
  { dpr: 1.15, taa: 1, ao: 8, rays: 1, sharp: .5, msaa: 0, sh0: 1024, sh1: 1536, sh2: 0, blur: 6, bloom: true, mirW: 256, mirEvery: 3, farEvery: 2, reach: .2, cars: .75 },
  { dpr: 1.45, taa: 1, ao: 8, ssr: 1, rays: 1, sharp: .5, msaa: 0, sh0: 1024, sh1: 2048, sh2: 0, blur: 6, bloom: true, mirW: 320, mirEvery: 2, farEvery: 2, reach: .5, cars: .9 },
  { dpr: 1.8, taa: 1, ao: 8, ssr: 1, rays: 1, sharp: .45, msaa: 0, sh0: 1024, sh1: 2048, sh2: 0, blur: 6, bloom: true, mirW: 384, mirEvery: 2, farEvery: 1, reach: .8, cars: 1 },
];
// safe drawing (DEV.safe): straight to the screen, nothing rewritten, fewer and simpler things. Edges stay jagged, so a few more dots
const SAFE = [
  { plain: 1, dpr: 1.35, sharp: 0, msaa: 0, blur: 6, reach: -.75, cars: .42 },
  { plain: 1, dpr: 1.5, sharp: 0, msaa: 0, blur: 6, reach: -.5, cars: .6 },
  { plain: 1, dpr: 2, sharp: 0, msaa: 0, blur: 6, reach: -.2, cars: .85 },
  { plain: 1, dpr: 2.4, sharp: 0, msaa: 0, blur: 6, reach: 0, cars: .95 },
];
export const HOURS = { pagi: 7.3, siang: 10.6, sore: 16.3, malam: 19.6 };

export class Game {
  // built piece by piece, so that a slower phone is never stuck in one long breath
  static async make(canvas, A, hooks, step) { const s = new Game(); await s.build(canvas, A, hooks, step); return s; }
  async build(canvas, A, hooks, step = async () => {}) {
    this.hooks = hooks; this.canvas = canvas; const g = this.g = new Gfx(canvas); await step(); this.sky = new Sky(g, A.clouds, A.awan); await step(); this.kit = new Kit(g, A); await step(); const c = this.city = new City(g, A, this.kit); await step(); this.sig = c.sig = new Signals(g, c); await step(); this.traffic = this.sig.tr = new Traffic(g, c, A); await step(); this.rider = new Rider(c, this.traffic); await step();
    this.ck = new Cockpit(g, A.cockpit, { dial: A.dial, dials: A.dials, atlas: A.decals, rects: A.decalRects, sets: A.decalSets }); this.rain = new Rain(g); this.air = new Wind(g); this.whip = 12; this.parts = []; // anything with step(dt, rider, game) and draw(rider, dt)
    this.mode = 'menu'; this.autopilot = false; this.hour = HOURS.sore; this.rainT = 0; this.wet = 0; this.cloud = .04; this.inp = { steer: 0, gas: 0, brake: 0 }; this.t = 0; this.fade = 1; this.fadeT = 0; this.skyT = 9; this.mapT = 9; this.stats = { pass: 0, near: 0 }; this.calm = matchMedia?.('(prefers-reduced-motion: reduce)').matches; this.view = { pitch: -.227, look: { x: 0, y: 0 }, calm: 1 }; this.tier = -1; this.T = DEV.safe ? SAFE : DEV.android ? PHONE : Math.min(screen.width, screen.height) < 700 ? POCKET : TIERS; this.top = this.T.length - 1; this.mode_ = 'auto'; this.fps = { a: 16.7, slow: 0, good: 0, bad: 0, hold: 4 }; this.v1 = V3(); this.v2 = V3(); this.ev = []; if (this.calm) this.view.calm = .25;
  }
  add(p) { this.parts.push(p); return p; }

  // how rich the picture may get: 'auto' goes by the frame rate, the others stay put
  gfx(mode = 'auto') { const n = this.T.length - 1, small = Math.min(screen.width, screen.height) < 700, au = DEV.android ? DEV.lv > 1 ? 0 : DEV.lv ? 1 : DEV.frail && DEV.ram > 7 ? 4 : 3 : small ? 3 : 4; this.mode_ = mode; this.top = DEV.android ? au : n; this.fps.cap = n; this.fps.rest = 0; this.fps.hold = 4; if (DEV.safe) { this.top = mode === 'tinggi' ? 3 : mode === 'sedang' ? 2 : mode === 'ringan' || DEV.lv > 1 ? 0 : DEV.lv || !DEV.copy ? 1 : 2; this.setTier(this.top); return; } this.setTier(mode === 'ringan' ? (DEV.android ? 2 : 1) : mode === 'sedang' ? 3 : mode === 'tinggi' ? n : au); }
  // the picture went while this was on. On Android straight to the plain one: a second time costs the player two minutes
  lighter() { const t = DEV.android ? this.tier > 1 ? 1 : 0 : Math.max(0, this.tier - 1); this.mode_ = 'auto'; this.top = Math.min(this.top, t); this.tier = -1; this.setTier(t); this.fps.hold = 6; }
  setTier(i) { i = clamp(i, 0, this.T.length - 1); if (i === this.tier) return; this.tier = i; const q = this.T[i], m0 = this.g.q.msaa; this.g.setQuality(q); if (!DEV.safe && ((q.msaa > 0) !== (m0 > 0) || this.a2c === undefined)) { const m = this.kit.plantMat; m.alphaToCoverage = q.msaa > 0; m.defines = { ...(m.defines.LEAFN ? { LEAFN: 1 } : {}), ...(q.msaa > 0 ? { A2C: 1 } : {}) }; m.needsUpdate = true; this.a2c = q.msaa > 0; } this.city.reach = q.reach; this.city.fillAt.x += 1e5; this.traffic.density = q.cars; this.traffic.fine = DEV.safe ? .3 : q.plain ? .5 : lerp(.75, 1.25, (i - 1) / (this.T.length - 2)); this.size(); }
  size() { const w = Math.max(1, this.canvas.clientWidth), h = Math.max(1, this.canvas.clientHeight), q = this.T[this.tier], d = Math.min(q.dpr, Math.max(1, window.devicePixelRatio || 1) * (q.dpr < 1 ? .8 : 1)), a = w / h, k = smooth(.55, 1.55, a), most = DEV.safe ? [.44, .66, 1.15, 1.65][this.tier] * (DEV.frail ? 1 : 1.7) : 2.6, big = Math.min(1, Math.sqrt(most * 1e6 / (w * h * d * d))); /* a page laid out for a desktop has four times the dots on the same small screen */ this.g.resize(w, h, d * big); const c = this.g.cam; c.aspect = a; c.fov = lerp(98, 63, k); c.updateProjectionMatrix(); this.view.pitch = -lerp(13, 12.5, k) * Math.PI / 180; this.g.fov0 = c.fov; this.hpx = h * d * big; this.kit.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / (h * d * big); this.g.cut = true; }

  // put the bike somewhere in town. o.at: [road, direction, metres]
  go(o = {}) {
    this.kaki?.reset(); this.wreck?.reset();
    const menu = o.mode === 'menu', W = this.city, R = this.rider; this.mode = o.mode || 'ride'; if (o.hour !== undefined) { this.hour = o.hour; this.shared = false; } else if (!o.keep) this.shared = true; if (this.shared) { this.hour = hourAt(clock.now()); this.rainT = this.wet = rainAt(clock.now()); } if (o.rain !== undefined) { this.rainT = o.rain; if (o.snap !== false) this.wet = o.rain; } /* no hour given: the one everybody has */ if (!o.keep) this.stats = { pass: 0, near: 0 };
    W.fillAt.y = -1e9; const s = W.enter(...(o.at || ['grandU', -1, 420])), L = W.path.look(s, {}); R.free = false; W.roam.R = R; R.reset(s, L.uni ? 2.25 - L.hw : L.dual < .5 ? -1.95 : L.hw > 5 ? -3.3 : -1.95, o.v ?? (menu ? 10 : 0)); R.where(); if (o.guide && W.guide) { W.roam.again(R); R.where(); } this.traffic.hour = this.hour; this.traffic.reset(R, menu ? 26 : 20); W.update(R); for (const p of this.parts) p.reset?.(R, this); this.skyT = 9; this.g.cut = true; this.fade = 1; this.fadeT = 0;
  }

  // the next turn on the way ahead. Nothing here is a choice to be made: he goes where he steers
  look() {
    const R = this.rider, C = this.city, j = R.crash ? null : C.next(R.s); this.nxt = j; const l = j?.seg.line;
    R.nextTurn = !j || j.kind === 'end' ? undefined : j.kind === 'u' ? { u: j.u, arc: C.arc(l, l.back, j.u) } : j.kind === 's' ? { turn: j.turn, arc: C.arc(l, j.u.into, j.u) } : j.exit ? { turn: j.turn, arc: C.arc(l, j.exit.line, j.exit.at !== undefined ? { at: j.exit.at } : undefined) } : undefined;
  }

  frame(dt) {
    dt = clamp(dt, 1 / 240, 1 / 18); if (this.mode === 'pause') return; const K = this.wreck, rdt = dt, C = this.cepat?.on ? this.cepat : null, F = this.kaki?.on ? this.kaki : null, H_ = this.kaki?.want; /* C: the tape is being wound forward, F: he is off the bike */ if (K?.on) dt = K.time(dt); else if (F) dt = F.waktu(dt); else if (this.kopi && !C && !F) { this.sip = Math.max(-14, (this.sip ?? -14) - dt); if (this.sip <= -14 && this.warn > .75 && this.rider.v > 6 && this.mode === 'ride' && !this.autopilot) { this.sip = 1.15; this.hooks.event?.({ type: 'kopi' }); } if (this.sip > 0) dt *= .42; } this.t += dt; const R = this.rider, Tf = this.traffic, menu = this.mode === 'menu', H = this.hooks, ev = this.ev; ev.length = 0;
    const manual = !menu && !this.autopilot, inp = C || F ? NIL : H_ ? HALT : manual ? this.inp : R.auto(dt), n = Math.max(1, Math.ceil(dt / .009)); if (!manual && !menu && !C && !F && Math.abs(this.inp.steer) + this.inp.brake + this.inp.gas > .4) H.takeover?.(); if (!manual && !menu && !C && !F) { const q = this.macet ??= { x: 0, z: 0, t: 0 }; if (Math.hypot(R.x - q.x, R.z - q.z) > .5) { q.x = R.x; q.z = R.z; q.t = 0; } else if (R.v > .3 && !R.crash) q.t += dt; /* the wheel turns and he stays where he is: wedged against a kerb */ if (Math.abs(R.d) > (R.L.hw || 4) + 7 || q.t > 3) { q.t = 0; this.respawn(); } } if (F) { if (!K?.on) F.tick(F.ldt ?? dt); } else if (C) C.step(dt); else if (manual) R.loose(); else if (R.free) { R.free = false; if (R.wrong || R.line && R.d > R.line.edge.hw + .5) this.respawn(); }
    if (K?.on) { R.v = 0; R.crash ??= { t: 0, v0: 0, side: 1 }; } else if (!C && !F) for (let i = 0; i < n; i++) R.step(dt / n, inp, this.wet, ev); if (!K?.on && !F) R.where(); if (H_ && !F) this.kaki.ready(R); this.look(); if (manual && !C && !F) this.against(dt, ev); const rv = R.v; if (C) R.v = Math.min(rv, .9); /* in that hurry nobody minds him */
    // --- the others
    this.sig.step(dt, R); Tf.hour = this.hour; putarJarum(this.city, R, this.hour); if (F) { const w = R.wrong; R.v = F.pace; R.wrong = true; Tf.step(dt, R); R.v = 0; R.wrong = w; } else Tf.step(dt, R); /* the drivers remember whom they go round: it has to stay the same him */ for (const p of this.parts) p.step?.(dt, F ? F.they(p === this.works) : R, this); R.tow = 0; if (C) { R.v = rv; R.crash = null; ev.length = 0; C.hurry(dt); this.fps.hold = Math.max(this.fps.hold, 1.5); }
    if (!C && !F) for (const v of Tf.list) { if (v.rdir !== 1) continue; if (v.side === undefined || Math.abs(v.rs) > 200) v.side = Math.sign(v.rs); if (v.side > 0 && v.rs < -v.len / 2 - 1 && !R.crash) { v.side = -1; if (!menu) { this.stats.pass++; ev.push({ type: 'pass', v }); } } else if (v.side < 0 && v.rs > v.len / 2 + 1) v.side = 1; }
    if (!R.crash && !menu && !C && !F) this.touch(ev); if (this.brong && !C && !F && (this.loud = (this.loud || 0) - dt) < 0 && R.v > 3) { this.loud = 2.2; this.part(20, 1); } this.lights(ev, menu || !!C || !!F); if (C || F) this.warn = 0; else if (!menu) this.alarm(dt);
    if (!menu && !R.crash && !C && !F) this.slip(dt, ev);
    for (const e of Tf.events) { if (C) continue; if (e.type === 'honk') { H.sound?.toot(e.v, e.k, e.me); if (e.k > 2 && !menu) ev.push({ type: 'awas', side: Math.sign(e.v.g) || 1 }); continue; } if (e.type === 'yell') { if (!menu) ev.push(e); continue; } if (e.type !== 'near' || F) continue; const big = e.v.c === 'truck' || e.v.c === 'bus', pan = clamp(e.v.g / 3, -1, 1); if (big && e.rel > 14) { R.push += (Math.sign(-e.v.g) || 1) * .4 * (e.rel / 40); R.shake = Math.max(R.shake, .4); } if (e.rel > 6) H.sound?.near(pan, big); if (!menu && !R.crash && e.gap < .5 && e.rel > 4 && e.v.v > .5) { this.stats.near++; ev.push({ type: 'near', gap: Math.max(.05, e.gap), v: e.v }); } }
    if (K) { const hit = !K.on && ev.find(e => e.type === 'crash'); if (hit && !menu) { if (F) { R.hd = F.hd; R.v = F.v; } ev.push({ type: 'wreck', w: K.start(this, hit) }); } K.step(dt, this); if (K.on && !K.told_ && K.real > [0, 2.7, 7.3, 9.2][K.sev]) { K.told_ = 1; this.hooks.event?.({ type: 'bill' }); } if (K.on && !manual && K.real > 9.5) this.hooks.event?.({ type: 'wake' }); } else if (R.crash) { if (R.crash.t > 1.15) this.fadeT = 1; if (R.crash.t > 2.5) this.respawn(); }
    // --- clock and weather
    Tf.jinak = this.autopilot || menu ? 1 : 0; if (this.shared) { const now = clock.now(); this.hour = hourAt(now); this.rainT = rainAt(now); } else if (!menu) this.hour = (this.hour + dt / 240 * (this.hour > 19.5 || this.hour < 4.6 ? 1.6 : 1)) % 24; this.wet = damp(this.wet, this.rainT, .35, dt); U.uWet.value = smooth(.05, .8, this.wet); U.uTime.value = this.t % 3600; if ((this.skyT += dt) > .12) { this.skyT = 0; this.sky.set(this.hour, smooth(0, 1, this.wet), this.cloud); this.g.setRain(this.wet > .03); }
    // --- a drag across the upper half of the screen turns the head
    { const k = this.view.look, a = this.gaze || (this.gaze = { x: 0, y: 0, on: 0 }), q = a.on ? 14 : 5; const w = this.glance; k.x = damp(k.x, a.on ? -a.x : w?.x || 0, q, dt); k.y = damp(k.y, a.on ? -a.y : w?.y || 0, q, dt); }
    // --- place everything
    const o = this.g; this.city.update(R); this.sky.shore(R.hd, 0); if (this.calm) R.shake *= .3; if (F) F.place(o, this.ck, this.view, dt); else R.place(o, this.ck, this.view, dt); const out = K?.on && K.view(o, rdt, this) || !!F && F.view(o, rdt); if (out !== this.outside) { this.outside = out; o.away = out; this.ck.root.visible = !out; o.cam.layers[out ? 'disable' : 'enable'](L_COCKPIT); o.cut = true; } o.post.uHurt.value = K?.on ? K.hurt : damp(o.post.uHurt.value, 0, 1.4, rdt); o.post.uPulse.value = K?.on ? K.beat : 0; { const k = K?.on ? K.held || 0 : 0, w = o.cam.aspect > 1; o.post.uHurtC.value.set(w ? -.22 * k : 0, w ? 0 : .20 * k); } o.post.uExpo.value = this.sky.expo * (K?.on ? 1 + (.42 + 1.4 * U.uNight.value) * K.hurt : 1); { const V = Math.abs(R.v), q = this.view.calm; o.shutter = F ? 1 / 420 : q < 1 ? 1 / 160 : lerp(1 / 110, 1 / 52, smooth(3, 19, V)); o.post.uSpd.value = .15 * q * smooth(7, 23, V) + (C ? .5 * C.k : 0) + (F ? .05 * F.lj + .10 * (F.sl || 0) : 0); U.uFlap.value = F ? F.flap || 0 : smooth(3, 21, V) * (1 + .4 * Math.abs(R.blow)); this.kit.uPx.value = 2 * Math.tan(o.cam.fov * Math.PI / 360) / this.hpx; if ((this.whip -= V * dt) < 0) { this.whip = 6 + Math.random() * 12; const w = R.L.hw || 4.25; if (V > 6 && !R.crash && !menu) H.sound?.swish(Math.random() < .75 ? -1 : 1, smooth(6, 23, V) * (1 - .1 * clamp(R.d + w, 0, 7))); } } const night = U.uNight.value, lights = night > .22 || this.wet > .4 ? 1 : 0, led = !manual || !!this.city.guide, tn = R.free && !R.line ? Math.abs(R.yr) > .16 ? R.yr : 0 : R.free && R.line && R.d > R.line.edge.hw - 1 && Math.abs(R.psi) > .3 ? R.psi : led && this.nxt && this.nxt.d < 60 ? this.nxt.kind === 'end' ? 1 : this.nxt.turn : R.seg?.u ? 1 : 0, sg = Math.abs(tn) > (R.free && !R.line ? .1 : .5) ? Math.sign(tn) : inp.steer > .55 ? 1 : inp.steer < -.55 ? -1 : 0; this.sgn = sg ? 1.4 : Math.max(0, (this.sgn || 0) - dt); if (sg) this.sgS = sg;
    if (!F || !out) this.ck.update(dt, { v: Math.min(Math.abs(R.v), 36), rpm: R.rpm, gear: R.v < .3 && R.thr < .05 ? 0 : R.gear, steer: R.steer, sigL: this.sgn > 0 && this.sgS < 0 ? 1 : 0, sigR: this.sgn > 0 && this.sgS > 0 ? 1 : 0, beam: this.beam ? 1 : 0, lights, fuel: .62 - (R.odo / 60000) % .5, throttle: R.thr, lean: R.lean + (R.tip || 0), call: this.orders?.state === 'tawar', buzz: R.buzz * this.view.calm, blow: R.blow, feet: R.feet, ph: R.ph, back: R.back, tip: R.tip || 0, crash: !!R.crash }, this.t);
    { const m = this.ck.mir, k = this.folk?.pillion ? .115 : 0; m[0].uC.value.x = damp(m[0].uC.value.x, .40 - k, 3, dt); m[1].uC.value.x = damp(m[1].uC.value.x, .60 + k, 3, dt); }
    if ((this.mapT += dt) > .2 && !(F && out)) { this.mapT = 0; this.phone?.(this.ck.phone, this); }
    this.mata = damp(this.mata || 0, this.city.redup || 0, 1.1, dt); if (this.mata > .004) o.post.uExpo.value = this.sky.expo * (1 + .55 * this.mata); /* his eyes get used to the dark between the lamps */
    if (lights && !F) { const q = this.v1.set(0, .82, -.60).applyMatrix4(this.ck.root.matrixWorld), f = this.v2.set(-Math.sin(R.steer) * .2, this.beam ? -.035 : -.085, -1).normalize().transformDirection(this.ck.root.matrixWorld); U.uHead.value.set(q.x, q.y, q.z, (this.beam ? 13 : 8.2) * (this.bright || 1) * smooth(.15, .7, night)); U.uHeadD.value.set(f.x, f.y, f.z, this.beam ? 1 : 0); } else U.uHead.value.w = 0;
    Tf.draw(R); K?.on && K.draw(); this.sig.draw(R, dt); for (const p of this.parts) p.draw?.(R, dt, this); const wv = Math.min(R.v, 27); this.rain.update(dt, smooth(.1, .9, this.wet), { x: o.fwd.x * wv, z: o.fwd.z * wv }); this.air.update(dt, menu ? 0 : smooth(5, 21, R.v) * (1 - .5 * smooth(.1, .6, this.wet)), R.blow * 9, { x: o.fwd.x * wv, z: o.fwd.z * wv }, { x: -o.fwd.z, z: o.fwd.x });
    { const O = this.city.origin, m = this.city.path.pos(R.s, 0, 0, this.v2), L = R.L || {}; U.uStr.value.set(Math.sin(R.rh), -Math.cos(R.rh), (L.hw || 4.25) + 5.5, lerp(.85, .35, L.pave || 0)); U.uStO.value.set(m.x, m.z, m.y, 0); o.org = O; }
    const c = this.v1.set(R.x + Math.sin(R.hd) * 34 - this.city.origin.x, R.y || 0, R.z - Math.cos(R.hd) * 34 - this.city.origin.z); if (!out) o.aimSun(this.ck.root.position, c); this.fade = damp(this.fade, this.fadeT, this.fadeT ? 5 : 3.2, rdt); o.post.uFade.value = clamp(this.fade * 1.04 - .02, 0, 1); o.render(dt); this.cepat?.after();
    H.sound?.update(dt, { rider: C?.on ? C.ear(R) : R, list: Tf.list.filter(v => !v.toll && v.c !== 'bike'), wet: this.wet, wood: .5, pave: .3, duck: menu ? .4 : R.crash ? .6 : 1, dead: K?.on && K.real > .9 || !!F }); for (const e of ev) H.event?.(e);
  }

  // how badly the brake is needed: 0 calm, 1 now
  alarm(dt) { const R = this.rider, v = R.v; let need = R.need > .5 ? 1 : 0; const stop = g => { if (g > 0 && v * v / (2 * Math.max(.8, g)) > 2.3) need = 1; }; if (R.line && v > 2) stop(this.traffic.stopAt({ v, d: R.d, wid: .7, len: 1.9, next: R.nextTurn }, R.line, R.ls, R.line.b - R.ls) - 1); if (this.orders?.near > 0) stop(this.orders.near); for (const q of this.traffic.list) if (q.rdir === 1 && q.rs > 0 && q.rs < 30 && Math.abs(q.rd - R.d) < q.wid / 2 + .5 && v > q.v) { const g = q.rs - q.len / 2 - 1.2; if ((v - q.v) ** 2 / (2 * Math.max(.6, g)) > 2.6) need = 1; } this.warn = damp(this.warn || 0, need, 9, dt); }

  // ran it while red? Noticed as the stop line goes by. Turning left is allowed here, so nothing is said until it is clear that he does not
  lights(ev, menu) { const R = this.rider, l = R.line, was = this.was; this.was = l ? { l, s: R.ls } : null; if (menu) return; if (l && was && was.l === l && l.stop !== undefined && !R.wrong) { const st = l.stop + 1.2, q = was.s < st && R.ls >= st && R.v > 1 && this.sig.state(l); if (q && !q.free && q.c === 'r') this.ran = { l, t: this.t, th: R.hd }; } const r = this.ran; if (r) { if (this.t - r.t > 6 || wrap(R.hd - r.th) < -.5) this.ran = null; else if (R.line !== r.l && Math.hypot(R.x - r.l.node.x, R.z - r.l.node.z) < r.l.node.trim * .72) { this.ran = null; ev.push({ type: 'red', l: r.l }); } } R.ran = this.ran; }
  // on the wrong side: people shout, and it had better not last
  against(dt, ev) { const R = this.rider; if (R.off_ !== this.offs) { const was = this.offs; this.offs = R.off_; if (was !== undefined && this.city.guide && this.orders?.near === null && !(this.offT > this.t)) { this.offT = this.t + 7; ev.push({ type: 'say', t: 'Rute dihitung ulang', ms: 1500 }); } } this.wrongT = R.wrong && R.v > 1 ? (this.wrongT || 0) + dt : Math.max(0, (this.wrongT || 0) - dt * 2); if (this.wrongT > 1.6 && !(this.warned > this.t)) { this.warned = this.t + 9; ev.push({ type: 'wrong' }); } }

  // between two of them with little to spare on either side
  slip(dt, ev) {
    const R = this.rider; this.slipT = Math.max(0, (this.slipT || 0) - dt); if (R.v < 1.5 || this.slipT > 0) return; let l = 9, r = 9, a = null, b = null; for (const v of this.traffic.list) { if (v.rdir !== 1 || v.off_ || v.c === 'bike' || Math.abs(v.f) > v.len / 2 + .7) continue; const w = Math.abs(v.g) - v.wid / 2 - .33; if (w > 1.2 || w < 0) continue; if (v.g < 0 && w < l) { l = w; a = v; } else if (v.g > 0 && w < r) { r = w; b = v; } }
    if (a && b && l + r < 1.35 && R.v - Math.min(a.v, b.v) > 1.4 && (a.c !== 'moto' || b.c !== 'moto')) { this.slipT = 2.2; this.stats.slip = (this.stats.slip || 0) + 1; ev.push({ type: 'slip', gap: l + r, n: this.stats.slip }); }
  }

  // contact with metal. Under twenty an hour nobody ends up on the ground, whoever ran into whom: he is knocked aside and the other one stands on his brakes. Above that it takes a real blow
  touch(ev) {
    const R = this.rider, Tf = this.traffic, v = Tf.hit(R); if (!v) { this.rub = 0; return; }
    // the side of the other one's box he is nearest to getting out of: which way that is (n), how squarely he points into it, how fast the two close in on each other there
    const sv = Math.sin(v.th), cv = Math.cos(v.th), c = Math.cos(v.th - R.hd), ac = Math.abs(c), as = Math.sqrt(Math.max(0, 1 - ac * ac)), dx = R.x - v.x, dz = R.z - v.z, ax = dx * sv - dz * cv, ay = dx * cv + dz * sv, px = v.len / 2 + .18 + ac * .85 - Math.abs(ax), py = v.wid / 2 + SIDE - R.slim + as * .85 - Math.abs(ay), end = px < py, sg = Math.sign(end ? ax : ay) || 1, nx = (end ? sv : cv) * sg, nz = (end ? -cv : sv) * sg;
    const into = nz * Math.cos(R.hd) - nx * Math.sin(R.hd), rt = nx * Math.cos(R.hd) + nz * Math.sin(R.hd), u = R.v * into + (end ? v.v * sg : 0), pen = Math.max(0, Math.min(px, py)), side = Math.abs(rt) > .3 ? Math.sign(rt) : -Math.sign(v.g) || 1, nose = end && sg > 0, two = v.c === 'bike' || v.c === 'moto';
    if (R.ghost > 0) { R.shove(0, side * .04); return; } const tell = type => { if (!this.rub && this.t > (this.rubT || 0)) { this.rubT = this.t + 1.5; ev.push({ type, v }); } this.rub = 1; }, out = k => { const p = Math.min(k, pen * .5 + .012); R.x += nx * p; R.z += nz * p; };
    // another player: they jostle, nobody goes down for it. What he sees of the two of them is never quite what I see
    if (v.ext) { if (nose && c > .3) return; out(.07); if (into > .5 && u > 0) R.v = Math.max(0, R.v - Math.min(u, .5 + u * .16)); else R.v *= .99; R.push = side * .7; if (!this.rub) { R.wob = Math.max(R.wob || 0, .7); R.shake = Math.max(R.shake || 0, .6); } tell(into > .5 && u > 3 ? 'bump' : 'rub'); return; }
    // how much of it he can take, in metres a second: from behind or into something standing, head on, a nose in his side, or his own nose in the side of somebody rushing across. Those who shoot through on the green after he jumped the red do not brake, so they count at any speed of his
    const lim = (two ? 9 : 10) * R.soft, fast = !!v.rush && nose && v.v > 7.5; if ((fast || Math.abs(R.v) > 5.5 * R.soft) && !(nose && c > .5) && u > (nose ? into > .5 ? lim * 1.25 : fast ? 7.5 : lim * .75 : !end && v.v > 6 ? lim * .65 : lim)) { Tf.co?.take(v); R.tumble(v, side); ev.push({ type: 'crash', v, front: c < -.5, end: true, side, ram: nose && into < .5, face: end }); return; }
    const first = !this.rub; out(.10);
    if (nose && c > .5) { /* from behind. He stood on the brake, and whoever drove behind him could not */ if (u > 5 * R.soft && !this.autopilot) { Tf.co?.take(v); R.tumble(v, side); ev.push({ type: 'crash', v, front: false, end: true, side, ram: true, face: true, belakang: 1 }); return; } if (first && u > 1.2) R.v = Math.max(R.v, Math.min(v.v * .8, R.v + u * .55)); v.v = Math.min(v.v, Math.max(0, R.v - 1)); if (u > 2) { if (first) { R.knock(nx, nz, Math.min(1.6, u * .16)); R.shake = Math.max(R.shake, .7); R.wob = Math.max(R.wob, .6); } tell('bump'); } return; } // from behind
    if (u > .8 && (into > .45 || nose)) { // square on: he stands, or is pushed along a little way
      if (nose) { Tf.co?.take(v); v.rush = null; Tf.ranT = 0; v.v = Math.min(v.v, .8); v.daze = 1.1; }
      if (into > .45) R.v = Math.max(0, end ? sg < 0 ? Math.min(R.v, v.v * c - .5 - u * .12) : 0 : R.v * (1 - into) * .8); else if (first) R.v *= .6;
      if (first) { R.knock(nx, nz, clamp(u * .2, .3, 3)); if (u > 2) { R.wob = Math.min(1.4, .3 + u * .15); R.shake = Math.min(1.3, .3 + u * .12); } } tell('bump'); return;
    }
    if (!end) { if (into < .7) { const q = wrap((c > 0 ? v.th : v.th + Math.PI) + side * .06 - R.hd); if (q * side > 0) R.hd += clamp(q, -.045, .045); } R.push = side * .8; } R.v *= .988; if (first) { const k = Math.min(1, .25 + Math.abs(R.v - v.v * c) * .14); R.wob = Math.max(R.wob, k); R.shake = Math.max(R.shake, .8 * k); } tell('rub'); // along the side
  }
  respawn() { this.wreck?.over(); const foot = this.kaki?.on; this.kaki?.home(); const R = this.rider, w = this.city.path.look(R.s, {}); /* hit on foot: the bike still stands where he left it */ R.crash = null; R.dive = R.wob = R.shake = R.kx = R.kz = 0; if (!foot) { R.free = false; R.reset(R.s + 3, w.uni ? 1.55 - w.hw : w.dual < .5 ? -2.6 : w.hw > 5 ? -4.2 : -2.9, 0); } R.ghost = 2.6; R.where(); this.traffic.co?.near(R.x, R.z, 16); this.traffic.list = this.traffic.list.filter(v => v.toll || v.ext || Math.hypot(v.x - R.x, v.z - R.z) > 16); this.fadeT = 0; this.g.cut = true; this.hooks.event?.({ type: 'up' }); }

  // where the phone sits on the glass: css pixels, turned with the bars
  phoneRect() { if (this.kaki?.on) { const b = document.getElementById('saku').getBoundingClientRect(); return b.width ? { x: b.x, y: b.y + 12, w: b.width, h: b.height - 24, a: Math.PI / 2 } : null; } const g = this.ck.phoneG, c = this.g.cam, w = this.canvas.clientWidth, h = this.canvas.clientHeight, v = this.v1, at = (x, y) => { v.set(x, y, .018).applyMatrix4(g.matrixWorld).project(c); return [(v.x * .5 + .5) * w, (.5 - v.y * .5) * h]; }, a = at(-.074, .038), b = at(.074, .038), d = at(-.074, -.038), e = at(.074, -.038), W = Math.hypot(b[0] - a[0], b[1] - a[1]), H = Math.hypot(d[0] - a[0], d[1] - a[1]), cx = (a[0] + b[0] + d[0] + e[0]) / 4, cy = (a[1] + b[1] + d[1] + e[1]) / 4; return { x: cx - W / 2, y: cy - H / 2, w: W, h: H, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
  horn() { const S = this.hooks.sound, R = this.rider; if (this.telolet) { if (this.tel > this.t) return; this.tel = this.t + (S?.telolet(0, .8) || 2.1) + .15; } else S?.horn(); /* the tune plays to its end: no plain horn on top of it */ this.part(this.telolet ? 46 : 26, this.telolet ? 1.7 : 1); for (const p of this.parts) p.horn?.(R, this); }
  // another bike under him, another jacket on him
  mount(bike, job) { this.bike = bike; this.job = job; this.ck.mount(bike, job); this.hooks.sound?.engine?.(bike); }
  // whoever is ahead in his way moves over. k: how impressed they are
  part(far, k) { const R = this.rider; for (const v of this.traffic.list) if (v.rdir === 1 && !v.ext && !v.rem && v.rs > 0 && v.rs < far && Math.abs(v.rd - R.d) < 2.1 + .5 * (k - 1) && v.c !== 'bike' && !(v.stay > 0)) { const sg = v.rd > R.d ? 1 : -1; if (v.c === 'moto') { v.fav = v.d + sg * 1.1 * k; v.wT = 0; } else if (v.seed < .8 || k > 1.3) { v.slide = clamp(v.slide + sg * .9 * k, -1.6 * k, 1.6 * k); v.mt = this.traffic.t + 6; } } }

  // drop or raise detail to hold the frame rate. A screen locked to 60 never shows that there is power to spare, so richer settings are simply tried out, and taken back if frames begin to drop
  pace(ms) {
    const f = this.fps; f.a = lerp(f.a, Math.min(ms, 90), .06); f.hold = Math.max(0, f.hold - ms / 1000); f.rest = Math.max(0, (f.rest || 0) - ms / 1000); if (f.hold > 0 || this.mode_ !== 'auto') return;
    if (DEV.android) { f.slow = f.a > (DEV.safe ? Math.max(27, (this.beat || 20) * 1.4) : 27) ? f.slow + ms / 1000 : 0; if (f.slow > 4 && this.tier > (DEV.lv || DEV.safe ? 0 : 1)) { this.setTier(this.tier - 1); f.slow = 0; f.a = 17; f.hold = 6; } return; } // there it only ever goes down: every step up means new surfaces and more to draw in the middle of a ride
    // elsewhere it is judged by whole handfuls of frames, so that a single hiccup, or coming back from another app, does not cost a step. A phone saving its battery shows
    // thirty a second whatever is drawn: a steady thirty is no reason to draw less
    const q = f.q ??= []; if (ms < 75) q.push(ms); if (q.length < 70) return; q.sort((a, b) => a - b); const at = k => q[Math.floor(q.length * k)], m = at(.6), cap = at(.1) > 31 && at(.8) < 35.5; q.length = 0;
    if (m > (cap ? 40 : 21.5)) { f.good = 0; if (++f.bad > 1 && this.tier > 0) { f.cap = this.tier - 1; f.rest = f.wait = Math.min(160, (f.wait || 12) * 2); this.setTier(this.tier - 1); f.hold = 2.5; f.bad = 0; } }
    else { f.bad = 0; if ((m < 18.4 || cap) && this.tier < Math.min(this.top, f.rest > 0 ? f.cap : 9)) { if (++f.good > 3) { f.good = 0; f.hold = 1.5; this.setTier(this.tier + 1); } } else f.good = 0; }
  }
}
void T;
