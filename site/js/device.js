// What this phone can take, and how the last ride ended. An Android app draws web pages inside itself, through whatever graphics driver
// the maker shipped, and one hiccup there takes the picture away or closes the app. So the game asks for less on Android, stays clear of
// the calls those drivers are known to trip over, and remembers when it went wrong.
const ua = navigator.userAgent || '', get = k => { try { return JSON.parse(localStorage.getItem('ojol.' + k)); } catch { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem('ojol.' + k) : localStorage.setItem('ojol.' + k, JSON.stringify(v)); } catch { } };
export const BUILD = '25 Des g';
// Asked for the desktop version of a site, a phone calls itself a Linux computer. What gives it away then: fingers, a small screen, and a graphics chip only phones have
const POCKET = /maleoon|mali-|immortalis|adreno|powervr|xclipse/i, linux = /Linux/i.test(ua) && !/Android|CrOS/i.test(ua) && navigator.maxTouchPoints > 0;
export const DEV = { android: (/Android|HarmonyOS|OpenHarmony|ArkWeb/i.test(ua) && !/Windows NT|iPhone|iPad/i.test(ua)) || (linux && (Math.min(screen.width, screen.height) < 600 || POCKET.test(get('gpu') || ''))), ram: navigator.deviceMemory || 8, chrome: +(/Chrom(?:e|ium)\/(\d+)/.exec(ua)?.[1] || 0), lv: 0, lite: false, gpu: '', gl: null, frail: false, meek: false, safe: false, copy: false, aa: false };

// ---- the picture is asked for before anything else: without it there is no point in fetching a town, and the chip's name decides how much to ask of it
export const glAttrs = { alpha: false, depth: DEV.android || linux, stencil: false, antialias: false, powerPreference: 'high-performance' };
const nameOf = gl => { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '').replace(/^ANGLE \((.*)\)$/, '$1').replace(/, OpenGL.*$/, '').slice(0, 60); };
export function openGL(canvas) {
  let why = ''; const on = e => { why = e.statusMessage || ''; }; canvas.addEventListener('webglcontextcreationerror', on); let gl = null; const aa = !(guard.log.lv > 0) && /maleoon/i.test(get('gpu') || '') && !/sedang|tinggi/.test(get('gfx') || ''); // smooth edges come with the canvas itself there, no extra pass
  try { gl = canvas.getContext('webgl2', { ...glAttrs, alpha: true, antialias: aa }); } catch (e) { why = String(e?.message || e); } canvas.removeEventListener('webglcontextcreationerror', on); DEV.gpu = get('gpu') || '';
  if (!gl) throw Object.assign(new Error('WebGL ' + (why || 'tidak bisa dibuka')), { gl: true, held: /block|context loss/i.test(why) || (guard.log.n > 0 && !!DEV.gpu) }); DEV.gl = gl; DEV.gpu = nameOf(gl); set('gpu', DEV.gpu);
  if (linux && POCKET.test(DEV.gpu)) DEV.android = true;
  // Huawei's own chips let go of any 3D picture after a few thousand times of showing it
  DEV.frail = DEV.android && /maleoon/i.test(DEV.gpu); guard.fit();
  // The safe way of drawing is for them, for any phone whose picture has gone before, and for every Android that is not known to be strong, unless a richer one was asked for by hand
  DEV.caps = { v: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS), t: gl.getParameter(gl.MAX_TEXTURE_SIZE), x: String(gl.getParameter(gl.VERSION)).slice(0, 60) };
  const strong = /Adreno.{0,8}\b(6[5-9]\d|7[3-9]\d|8\d\d)\b|Mali-G(7[1-9]\d|9\d\d)|Immortalis|Xclipse 9/i.test(DEV.gpu) && DEV.ram >= 6; DEV.meek = DEV.android && (DEV.lv > 0 || !strong); DEV.safe = DEV.meek && (DEV.frail || !/sedang|tinggi/.test(get('gfx') || '')); DEV.aa = DEV.safe && !!gl.getContextAttributes()?.antialias;
  // Two logs from a Maleoon phone: dead after 5214 and 5916 pictures shown, whatever was in them, fresh graphics in between or not. So it seems to be the showing itself.
  // There the picture is drawn out of sight, read back and painted onto an ordinary canvas: the browser never has to pass a 3D picture to the screen
  // It held (23 Dec). The full picture, shown the same way, still went after 7923 (some 27 passes and 60 rewritten buffers each). So that chip draws in one pass, rewriting nothing,
  // and puts what it saves into sharpness: smooth edges, more dots, and shade painted ahead of time instead of shadow maps.
  // The full picture was still there for whoever asked for it by hand, until a third log (23 Dec, 18.05) showed it gone after 1430. So there it is never drawn at all: Sedang and Tinggi mean more dots
  DEV.copy = !canvas.isConnected && (DEV.frail || (DEV.safe && DEV.lv > 1)); return gl;
}

export function canGL() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }

// ---- the last ride: a note is kept while it runs and thrown away on leaving. A note still there a moment later means it was cut off
const FRESH = 75; let t0 = Date.now(), off = false, note = null, shown = -1e9, healed = false;
export const guard = {
  prev: null, ev: '', log: (() => { const j = get('jaga') || { lv: 0, n: 0 }; if (!(j.v >= 12)) { j.v = 12; j.lv = 0; j.n = 0; delete j.min; delete j.max; delete j.ok; } return j; })(), // counted by an older game: the drawing has changed since, so start at the plain picture and not below it
  did(k) { this.ev = k; },
  open() {
    const p = get('hidup'), j = this.log; if (DEV.android && p && (Date.now() - p.t) / 1000 < FRESH) { this.prev = p; j.n++; j.why = 'mati mendadak'; j.at = p.s; j.sec = p.sec; j.g = p.g; j.ev = p.ev; this.harder(p.safe); if (p.safe && p.live > 20) j.min = Math.min(j.min || 999, p.live); set('gfx', 'auto'); set('jaga', j); }
    this.fit(); t0 = Date.now(); this.beat('muat');
  },
  // one step down. Whoever fell while drawing the safe way already goes straight to the last rung: half the load, and the graphics started afresh on purpose now and then
  harder(safe) { const j = this.log, soft = /maleoon/i.test(get('gpu') || ''); j.ok = 0; if (soft && (!safe || /sedang|tinggi/.test(get('gfx') || ''))) { set('gfx', 'auto'); return; } j.lv = safe && !soft ? 2 : Math.min(2, (j.lv || 0) + 1); }, // on that chip more dots than usual are the player's own choice: losing the picture means back to what it was before
  fit() { DEV.lv = DEV.android ? this.log.lv || 0 : 0; DEV.lite = DEV.android && (DEV.ram <= 4 || DEV.lv > 0); },
  beat(s = note?.s, x) { if (off) return; note = { t: Date.now(), s, sec: Math.round((Date.now() - t0) / 1000), ...x }; set('hidup', note); if (!healed && note.sec > 600 && this.log.lv > 0) { healed = true; const j = this.log; if (DEV.frail && j.n > 2) { set('jaga', j); return; } /* that chip has let go often enough at the richer one (log of 24 Dec: 3 of 5 rides, none of 3 at the last rung) */ if (j.lv > 1 || (j.lv === 1 && !DEV.frail && j.n < 2)) j.lv--; set('jaga', j); } }, // ten good minutes: next time a notch richer again
  note(err) { this.log.err = err; set('jaga', this.log); },
  // just back from another app? Then the phone took the memory for that, and the game is not to blame
  get waking() { return document.hidden || performance.now() - shown < 5000; },
  bye() { off = true; set('hidup', null); }, hello() { off = false; shown = performance.now(); this.beat(); },
  // the picture went while it ran: lighter from now on
  worse(why, g, sec) { const j = this.log; j.n++; j.why = why; j.g = g; j.ev = this.ev; j.at = note?.s; j.sec = Math.round(sec ?? (Date.now() - t0) / 1000); if (DEV.safe && j.sec > 8) j.min = Math.min(j.min || 999, j.sec); if (DEV.android) this.harder(DEV.safe); set('jaga', j); this.fit(); },
  // how long the graphics may live before being started afresh on purpose, in seconds. For ever: on the phone it was made for it did not help
  get span() { return 1e9; },
  lived(sec) { const j = this.log; if (!DEV.safe || sec < (j.max || 0) + 5) return; j.max = Math.round(sec); if (j.max > 900 && !(j.min < j.max)) j.ok = 1; set('jaga', j); },
  forgive() { this.log.lv = 0; set('jaga', this.log); this.fit(); },
};

// ---- the last few rides, to be copied and sent when something is wrong: how it was drawn, how much, for how long, and the last half minute in steps
const runs = get('terbang') || []; let run = null, tail = [];
export const flight = {
  open(o) { const p = runs[0]; if (p && !p.end) p.end = guard.prev ? 'mati mendadak' : 'ditutup'; run = { t: Date.now(), lv: DEV.lv, safe: DEV.safe ? 1 : 0, copy: DEV.copy ? 1 : 0, s: 0, f: 0, d: 0, v: 0, pk: 0, hz: 0, ...o }; tail = []; runs.unshift(run); runs.length = Math.min(8, runs.length); runs.forEach((r, i) => { if (i > 2) delete r.tail; }); set('terbang', runs); },
  // every couple of seconds. s: seconds alive, f: pictures drawn so far, d: draws, v: corners, hz: the screen's own pace, at: where
  tick(q) { if (!run) return; const n = q.f - run.f, k = Math.min(1, n / Math.max(1, q.f)); run.fps = q.s > run.s ? Math.round(n / (q.s - run.s)) : run.fps; run.d = Math.round(run.d + (q.d - run.d) * k); run.v = Math.round(run.v + (q.v - run.v) * k); run.pk = Math.max(run.pk, q.v); run.s = +q.s.toFixed(0); run.f = q.f; run.hz = q.hz; run.at = q.at; run.ev = guard.ev; run.new = q.new; const m = performance.memory; if (m) run.mb = Math.round(m.usedJSHeapSize / 1048576); tail.push(`${run.s}:${q.f}/${run.fps || 0}/${q.d}/${Math.round(q.v / 1000)}/${q.kmh}`); if (tail.length > 16) tail.shift(); run.tail = tail.join(' '); set('terbang', runs); },
  end(why, s, f) { if (!run) return; run.end = why; if (s) run.s = Math.round(s); if (f) run.f = f; set('terbang', runs); run = null; },
  text(extra) {
    const z = n => String(n).padStart(2, '0'), cap = DEV.caps || {}; return [`Catatan Ojol BSD, versi ${BUILD}`, `${DEV.gpu || 'GPU tidak dikenal'}, Chrome ${DEV.chrome || '?'}, RAM ${DEV.ram} GB, layar ${screen.width}x${screen.height}@${+(devicePixelRatio || 1).toFixed(2)}, halaman ${innerWidth}x${innerHeight}${window.top !== window ? ' dalam bingkai' : ''}, ${(/\(([^)]*)\)/.exec(ua)?.[1] || '').slice(0, 40)}, tingkat ${DEV.lv}${DEV.safe ? ' aman' : ''}${DEV.copy ? ' salin' : ''}, vec4 ${cap.v || '?'}, tekstur ${cap.t || '?'}, ${cap.x || ''}`, extra || '', ...runs.map((r, i) => { const d = new Date(r.t); return `${i + 1}) ${d.getDate()}/${d.getMonth() + 1} ${z(d.getHours())}.${z(d.getMinutes())} ${r.safe ? 'aman' : 'biasa'}${r.lv}${r.copy ? ' salin' : ''}, ${r.px || '?'}, layar ${r.hz || '?'} Hz, hidup ${r.s} dtk, ${r.f} gambar, ${r.fps || '?'}/dtk, ${r.d} tempelan, ${Math.round(r.v / 1000)}rb sudut (puncak ${Math.round(r.pk / 1000)}rb), memori ${r.mb || '?'} MB, segar ${r.new || 0}x, ${r.end || 'masih jalan'}, habis ${r.ev || '-'}, ${r.at || '-'}${r.tail && i < 3 ? `\n   ${r.tail}` : ''}`; })].filter(Boolean).join('\n');
  },
};
addEventListener('pagehide', () => guard.bye()); addEventListener('pageshow', e => { if (e.persisted) guard.hello(); }); document.addEventListener('visibilitychange', () => document.hidden ? guard.bye() : guard.hello());

// ---- things older browsers lack
if (!Array.prototype.findLastIndex) Object.defineProperty(Array.prototype, 'findLastIndex', { value(f, t) { for (let i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return i; return -1; } });
{ const C = globalThis.CanvasRenderingContext2D?.prototype; if (C && !C.roundRect) C.roundRect = function (x, y, w, h, r) { r = Math.min(Array.isArray(r) ? r[0] : +r || 0, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; }

// ---- smaller copies of a picture, one after the other, drawn by hand. generateMipmap is where Android drivers fall over: called a few
// times in a row, or on a texture array, it can take the whole context down. Same result, plain draws
export function safeMips(gl) {
  const size = new WeakMap(), T2 = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY, s2 = gl.texStorage2D, s3 = gl.texStorage3D, bound = t => gl.getParameter(t === TA ? gl.TEXTURE_BINDING_2D_ARRAY : gl.TEXTURE_BINDING_2D); let P = null, count = 0;
  gl.texStorage2D = (t, n, f, w, h) => { s2.call(gl, t, n, f, w, h); const x = t === T2 && bound(t); if (x) size.set(x, { n: Math.floor(n), f, w, h, d: 0 }); };
  gl.texStorage3D = (t, n, f, w, h, d) => { s3.call(gl, t, n, f, w, h, d); const x = t === TA && bound(t); if (x) size.set(x, { n: Math.floor(n), f, w, h, d }); };
  const make = arr => { const p = gl.createProgram(), sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }, a = sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }'), b = sh(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp int; precision highp ${arr ? 'sampler2DArray' : 'sampler2D'}; uniform ${arr ? 'sampler2DArray' : 'sampler2D'} t; uniform ivec3 q; out vec4 o; vec4 g(ivec2 p){ p=min(p,textureSize(t,q.x).xy-1); return texelFetch(t,${arr ? 'ivec3(p,q.y)' : 'p'},q.x); } void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*2; o=(g(p)+g(p+ivec2(1,0))+g(p+ivec2(0,1))+g(p+ivec2(1,1)))*.25; }`); gl.linkProgram(p); gl.deleteShader(a); gl.deleteShader(b); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('mips ' + gl.getProgramInfoLog(p)); return { p, t: gl.getUniformLocation(p, 't'), q: gl.getUniformLocation(p, 'q') }; };
  gl.generateMipmap = t => {
    const x = bound(t), z = x && size.get(x); if (!z || z.n < 2 || gl.isContextLost()) return; P ??= {}; const arr = t === TA, k = arr ? 'a' : 'p', caps = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL], was = caps.map(c => gl.isEnabled(c)), prog = gl.getParameter(gl.CURRENT_PROGRAM), df = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), rf = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), vp = gl.getParameter(gl.VIEWPORT), va = gl.getParameter(gl.VERTEX_ARRAY_BINDING), unit = gl.getParameter(gl.ACTIVE_TEXTURE), cm = gl.getParameter(gl.COLOR_WRITEMASK), T15 = gl.TEXTURE0 + 15;
    P[k] ??= make(arr); P.v ??= gl.createVertexArray(); gl.activeTexture(T15); const b15 = gl.getParameter(gl.TEXTURE_BINDING_2D), tmp = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(T2, tmp); s2.call(gl, T2, 1, z.f, Math.max(1, z.w >> 1), Math.max(1, z.h >> 1)); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, tmp, 0); gl.activeTexture(unit);
    for (const c of caps) gl.disable(c); gl.colorMask(true, true, true, true); gl.bindVertexArray(P.v); gl.useProgram(P[k].p); gl.uniform1i(P[k].t, unit - gl.TEXTURE0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) for (let l = 0; l < Math.max(1, z.d); l++) for (let i = 1; i < z.n; i++) { const w = Math.max(1, z.w >> i), h = Math.max(1, z.h >> i); gl.viewport(0, 0, w, h); gl.uniform3i(P[k].q, i - 1, l, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); arr ? gl.copyTexSubImage3D(TA, i, 0, 0, l, 0, 0, w, h) : gl.copyTexSubImage2D(T2, i, 0, 0, 0, 0, w, h); }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, df); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rf); gl.deleteFramebuffer(fb); gl.activeTexture(T15); gl.bindTexture(T2, b15); gl.deleteTexture(tmp); gl.activeTexture(unit); caps.forEach((c, i) => was[i] ? gl.enable(c) : gl.disable(c)); gl.colorMask(...cm); gl.bindVertexArray(va); gl.useProgram(prog); gl.viewport(...vp); count++; gl.flush();
  };
  return { reset() { P = null; }, get count() { return count; } };
}
