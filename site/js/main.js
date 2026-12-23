// The page around the road: loading gauge, start sheet, stick and pedal, one lean strip of signs in the sky, workshop. Everything about orders lives in the phone (hp.js).
import { DEV, guard, flight, openGL, canGL } from './device.js';
import { loadAssets, prepare, rig as fetchRig } from './assets.js';
import { Game } from './game.js';
import { Sound } from './sound.js';
import { Orders, SHOP, SERVIS } from './orders.js';
import { Crash } from './crash.js';
import { Beacon, Marks } from './glow.js';
import { People } from './people.js';
import { Works } from './works.js';
import { Life } from './life.js';
import { Hp } from './hp.js';
import { drawPhone, manoeuvre, rp, dist } from './phone.js';
import { Shouts } from './shout.js';
import { Run, KARIER } from './run.js';
import { base, BIKES, SWAP } from './cards.js';
import { RunUI } from './runui.js';
import { clock, eventAt, CROWD } from './clock.js';
import { TAG } from './feed.js';
import { Mates } from './mates.js';
import { Online } from './online.js';
import { SAPA } from './wire.js';
import { Nisan } from './nisan.js';

const $ = id => document.getElementById(id), root = document.documentElement, body = document.body, sleep = ms => new Promise(r => setTimeout(r, ms)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const store = { get(k, d) { try { const v = localStorage.getItem('ojol.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('ojol.' + k, JSON.stringify(v)); } catch { } } };
const OUCH = { truck: ['Nyundul truk. Truknya nggak kerasa.'], bus: ['Kalah sama bus. Selalu.'], car: ['Senggolan sama mobil.', 'Mobil orang penyok, damai di tempat.'], moto: ['Tabrakan sesama motor.'], front: ['Adu banteng. Jangan ambil jalur orang.'], bike: ['Nyenggol yang lagi gowes. Minta maaf dulu.'] };
let game, orders, beacon, marks, hp, folk, ui, mates, net, nisan, run = null, sound = new Sound(), auto = false, state = 'load', touch = matchMedia('(pointer:coarse)').matches, last = 0, coach = store.get('coach2', 0), gfx = store.get('gfx', 'auto');
let job_ = store.get('kerja', 'baru'), nama = store.get('nama', ''); const karier = { ...KARIER, ...store.get('karier', {}) }; if (!nama) { nama = 'Abang ' + (100 + Math.floor(Math.random() * 900)); store.set('nama', nama); }
root.classList.toggle('touch', touch);

const show = (id, on) => { $(id).hidden = !on; }, put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const say = (t, cls = '', ms = 1700) => { const p = document.createElement('p'); p.textContent = t; if (cls) p.className = cls; const box = $('toast'); while (box.children.length > (cls === 'talk' ? 1 : 0)) box.firstChild.remove(); box.append(p); setTimeout(() => { p.classList.add('bye'); setTimeout(() => p.remove(), 320); }, ms); };
const buzz = p => { try { navigator.vibrate?.(p); } catch { } }, km = m => (m / 1000).toFixed(1).replace('.', ','), stars = n => n.toFixed(1).replace('.', ',');
const save = () => { store.set('job', orders.own); store.set('marks', [...marks.have]); store.set('karier', karier); if (run) store.set('kredit', run.s.done ? null : run.s); };
const owed = () => { const s = store.get('kredit', null); return s && s.v === 1 && !s.done ? s : null; };

function paintMenu() {
  const sv = owed(), rk = store.get('rekor', null); const W = $('who'); W.classList.toggle('ada', !!sv); if (sv) W.firstElementChild.style.setProperty('--i', Object.keys(BIKES).indexOf(sv.bike)); put(W.querySelector('strong'), sv ? BIKES[sv.bike].n : 'Mau narik, Bang?'); put(W.querySelector('span'), sv ? sv.n ? `${sv.n} cicilan lunas, dompet ${rp(sv.d.money)}` : 'Kredit baru jalan' : rk ? `Rekormu ${rk.n} cicilan dalam satu kredit` : 'Kredit motor dulu, 12 kali cicilan'); if ($('nama').value !== nama && document.activeElement !== $('nama')) $('nama').value = nama;
  put($('start'), sv ? `Lanjut cicilan ke-${sv.n + 1}` : 'Ambil motor kredit'); show('baru', !!sv); $('auto2').setAttribute('aria-checked', auto); $('auto2').hidden = $('auto2').disabled = !!run; $('snd').setAttribute('aria-checked', sound.on); $('shopB').hidden = !!run;
  for (const b of $('gfx').children) { const on = b.dataset.v === gfx; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
  $('hint').textContent = touch ? 'Antar order, bayar cicilan sebelum waktunya habis, pilih kartu, ganti motor. Order dan peta ada di HP di setang.' : 'Panah atau WASD buat gas, rem dan belok. H klakson, M ambil HP, P berhenti.'; kini();
}
// what it is like in town this minute, the same for everybody
function kini() { const h = game.hour, e = eventAt(clock.now()); put($('kini'), `Jam ${String(Math.floor(h)).padStart(2, '0')}.${String(Math.floor(h % 1 * 60)).padStart(2, '0')}, ${game.rainT > .75 ? 'hujan deras' : game.rainT > .3 ? 'hujan' : h > 18.6 || h < 5.2 ? 'malam' : 'cerah'}. ${riders()} ojol lagi narik${e ? `. ${e.n}` : ''}`); }
const riders = () => (mates ? mates.room + mates.H.size : CROWD - 1) + 1;
let pend = 0; const SPOTS = [['grandU', -1, 260], ['utamaS', 1, 420], ['damai', 1, 60], ['grandT', -1, 700], ['bumi', -1, 700]], preview = () => { clearTimeout(pend); pend = setTimeout(() => { if (state === 'menu') game.go({ mode: 'menu', at: SPOTS[Math.floor(Math.random() * SPOTS.length)] }); }, 140); };
// everything bolted on, learned and drunk, handed to the ride. On a loan the cards say so, otherwise the workshop
function fit() {
  let S = run?.S; if (!S) { S = base(); if (orders.has('rem')) S.pads *= 1.25; if (orders.has('jok')) S.mood *= .7; if (orders.has('karbu')) S.tune *= 1.14; if (orders.has('ban')) S.firm += 2.4; if (orders.has('telolet')) S.horn = 1; if (orders.d.rusak) { S.pads *= .68; S.tune *= .74; } }
  orders.S = S; const R = game.rider; R.pads = S.pads; R.tune = S.tune; R.top = S.top; R.heatK = S.heat; R.firm = S.firm; R.steerK = S.steer; R.slim = S.slim; R.soft = S.soft; R.wetK = S.wet; R.joltK = S.jolt; R.kerbK = S.kerb; R.cvt = S.cvt; R.bent = !run && orders.d.rusak ? 1 : 0; game.telolet = !!S.horn; game.brong = !!S.brong; game.kopi = !!S.kopi; game.bright = S.light; game.mount?.(run ? run.s.bike : 'bebek', run ? run.s.job : 'baru');
}

// kind: 'kredit' the loan, 'santai' riding about with nothing owed. again: on from where he was
function ride(kind, again) {
  sound.start(); sound.tick(); setTimeout(() => shouts.load(), 2600); state = 'ride'; soon = 1; mode = kind; const L = again && kept(kind), sv = kind === 'kredit' && again ? owed() : null; if (kind === 'kredit') { store.set('kredit', null); run = null; run = new Run(sv || { job: job_ }, karier, loan); } else run = null; if (run) auto = false;
  body.classList.add('ride'); body.classList.toggle('kredit', !!run); show('menu', false); show('over', false); show('hud', true); show('cicil', !!run); game.autopilot = auto; root.classList.toggle('auto', auto); orders.start(run); marks.reset(run ? new Set(run.s.lm ??= []) : undefined); if (!run && orders.d.hit) orders.nextDay(); fit(); game.go({ at: L ? L.at : ['utamaS', 1, 150 + Math.floor(Math.random() * 26) * 9] }); /* everybody sets out from the same stretch of road */ if (!run && auto) orders.on = true; beacon.set(null); clearHold(); $('start').blur(); ui.key = ''; hudT = 9; hud(0); if (run) ui.hud(run, orders); evt = eventAt(clock.now())?.id ?? -1; save(); net.open(); net.along(); net.board();
  if (run?.s.phase) { table(); return; } if (L?.o) pickUp(L.o); else setOff();
}
let mode = 'kredit', evt = -1, wetT = 0;
function setOff() { if (!coach && !auto) teach(0); else say(run ? `Cicilan ke-${run.s.n + 1}: ${rp(run.due)}` : orders.on ? 'Order pertama sebentar lagi masuk.' : 'Order lagi dimatikan. Nyalakan lewat HP.', run ? 'big' : '', 2600); }

// ---- the loan speaks up
function loan(k, d) {
  if (k === 'lunas' || k === 'motor' || k === 'tamat') net?.along(k === 'tamat' ? d.why : ''); if (k === 'sheet') { if (orders?.run && orders.run === run) fit(); } else if (k === 'mepet') { say('30 detik lagi jatuh tempo!', 'bad', 3000); sound.order?.(); buzz([60, 60, 60]); } else if (k === 'tunggu') say('Jatuh tempo. Leasing nunggu sampai order ini selesai.', 'bad', 3600);
  else if (k === 'lunas') { d.fresh = 1; setTimeout(() => { sound.stamp?.() ?? sound.thunk(1); buzz(60); }, 180); table(); } else if (k === 'buka') { ui.fresh.push(d); if (state === 'ride') say(`Kebuka: ${d.n}`, 'gold', 3000); } else if (k === 'tamat') done_();
}
// at the table everything else stands still
// the bikes that may be chosen soon come in quietly, one at a time
async function ahead() { const n = run?.s.n ?? 0; for (const k of [3, 6, 9]) if (run && n < k && k - n < 3) for (const id of SWAP[k]) { try { await fetchRig(id); } catch { } } }
// the picture behind the paper is a calm one: let him come to rest first, unseen
function calm() { if (game.fade < .02) return; const G = game.g, r = G.render; G.render = () => { }; for (let i = 0; i < 14; i++) game.frame(1 / 30); G.render = r; game.fade = game.fadeT = 0; G.cut = true; game.frame(1 / 60); game.frame(1 / 60); }
function table() { body.classList.add('meja'); calm(); state = 'meja'; clearKeys(); show('coach', false); hp.down(true); body.classList.add('stop'); game.mode = 'pause'; save(); ui.table(run); }
function done_() { if (!net.on) nisan.add({ n: nama, c: run.s.n, b: run.s.bike, w: run.s.done.why, x: game.rider.x, z: game.rider.z }); body.classList.add('meja'); calm(); state = 'meja'; clearKeys(); hp.down(true); store.set('lanjut', null); save(); body.classList.add('stop'); game.mode = 'pause'; ui.over(run, tally(run)); }
// today's best is kept apart from the best ever; gives back his place on today's board
function tally(r) { const d = hariKe(), b = store.get('hariIni', null), n = r.s.n, om = r.s.d.today; if (!n) return 0; if (!b || b.day !== d || n > b.n || n === b.n && om > b.om) store.set('hariIni', { day: d, n, om }); return mates.rows('hari', mine('hari')).find(e => e.me)?.i || 0; }
function next(what) {
  if (what === 'jalan') { show('angsur', false); body.classList.remove('stop', 'meja'); state = 'ride'; soon = 1; game.mode = 'ride'; last = 0; ui.key = ''; save(); if (run.s.n === 0) setOff(); else say(`Cicilan ke-${run.s.n + 1}: ${rp(run.due)}`, 'big', 2600); setTimeout(ahead, 4000); }
  else if (what === 'lagi') { show('over', false); body.classList.remove('stop', 'meja'); ride('kredit'); } else if (what === 'papan') openBoard(); else { show('over', false); quit(); }
}
// ---- where he was, in case the picture goes and the page has to start over
function keep() { if (state === 'ride' && !down && !auto) keepAt(); }
function keepAt() { const R = game.rider, l = R.line, o = orders.o, st = orders.state; if (!l) return; if (run) store.set('kredit', run.s.done ? null : run.s); store.set('lanjut', { t: Date.now(), k: mode, at: [l.edge.id, l.dir, Math.round(R.ls)], o: o && (st === 'jemput' || st === 'antar') ? { ...o, from: orders.P.indexOf(o.from), to: orders.P.indexOf(o.to), st } : null }); }
const kept = (k = mode) => { const L = store.get('lanjut', null); return L && L.at && L.k === k && Date.now() - L.t < 9e5 ? L : null; };
function pickUp(q) { const o = { ...q, from: orders.P[q.from], to: orders.P[q.to] }; if (!o.from || !o.to) return; orders.take(o, game.rider); if (q.st === 'antar') { orders.board(game.rider, game); o.time = q.time; } o.mood = q.mood ?? o.mood; }
// one line about the machine, worth a screenshot when something is wrong
function rig() { const j = guard.log, f = 1000 / Math.max(4, game.fps.a); $('rig').textContent = `${DEV.gpu || 'GPU tidak dikenal'}, ${Math.round(f)} fps, grafis ${DEV.safe ? 'aman ' : ''}${game.tier + 1} dari ${game.T.length}${DEV.chrome ? `, Chrome ${DEV.chrome}` : ''}${j.n ? `. Putus ${j.n} kali, terakhir ${j.why}${j.sec ? ` di detik ${j.sec}` : ''}${j.g ? `, grafis ${j.g}` : ''}${j.ev ? `, habis ${j.ev}` : ''}` : ''}${j.err ? `. ${j.err}` : ''}`; }
function halt() { if (state !== 'ride' || down) return; keep(); state = 'pause'; body.classList.add('stop'); rig(); game.mode = 'pause'; sound.pause(true); const d = orders.d; $('tally').textContent = run ? `Cicilan ke-${run.s.n + 1}: ${rp(d.money)} dari ${rp(run.due)}` : `Hari ini ${rp(d.today)} dari ${rp(orders.target)}, jalan ${km(game.rider.odo)} km`; put($('quit'), run ? 'Simpan, lanjut nanti' : 'Selesai narik'); $('drop').disabled = !orders.o; $('drop').hidden = !orders.o || orders.state === 'tawar'; show('halt', true); paintMenu(); $('resume').focus({ preventScroll: true }); }
function resume() { if (state !== 'pause') return; show('halt', false); show('shop', false); body.classList.remove('stop'); state = 'ride'; game.mode = 'ride'; game.autopilot = auto; root.classList.toggle('auto', auto); if (sound.on) sound.pause(false); last = 0; clearKeys(); }
function quit() { if (state === 'pause') keepAt(); show('halt', false); body.classList.remove('stop', 'kredit', 'meja'); hp.down(true); if (!run || run.s.done) store.set('lanjut', null); save(); state = 'menu'; run = null; orders.start(null); fit(); marks.reset(); orders.state = 'off'; orders.g.set(null); game.rider.load = 0; folk.board(null); beacon.set(null); auto = false; root.classList.remove('auto'); body.classList.remove('ride'); show('hud', false); $('toast').textContent = ''; net.shut(); net.board(); shutSapa(); show('menu', true); paintMenu(); if (sound.on) sound.pause(false); preview(); $('start').focus({ preventScroll: true }); }

// ---- the first minute: one thing at a time, gone as soon as it has been done
const LESSON = [['Dorong stik pelan-pelan buat gas', 'Tahan panah atas buat gas', () => game.rider.v > 4], ['Geser kiri kanan buat belok', 'Panah kiri kanan buat belok', () => Math.abs(game.inp.steer) > .35], ['Tekan pedal REM buat ngerem', 'Tahan panah bawah buat rem', () => game.inp.brake > .3], ['Ketuk HP di setang buat order', 'Tekan M buat ambil HP', () => hp.up]];
let lesson = -1, lessonT = 0; function teach(i) { lesson = i; lessonT = 0; const l = LESSON[i]; if (!l || (i === 3 && store.get('phone', 0))) { lesson = -1; show('coach', false); coach = 1; store.set('coach2', 1); return; } put($('coach'), touch ? l[0] : l[1]); show('coach', true); }

// ---- things the game reports
const hooks = {
  sound,
  event(e) {
    const k = e.type; orders?.events(e, game.rider); if (k === 'shift') sound.shift(); else if (k === 'near') { if (e.rel > 6 && performance.now() - mepet > 3500) { mepet = performance.now(); say(`Mepet! ${Math.round(e.gap * 100)} cm`); } } else if (k === 'slip') { mepet = performance.now(); sound.slip?.(1); if (run) run.nerve(1); say(run ? `Nyelip! Nyali +${Math.round(run.brave * 100)}%` : `Nyelip! Sisa ${Math.round(e.gap * 100)} cm`); } else if (k === 'scrape') sound.scrape(e.k); else if (k === 'rub') { sound.scrape(1); buzz(40); run?.nerve(-1); if (!yell(e.v, 'senggol', .75)) say(named(e.v) ? `Senggolan sama ${named(e.v)}` : 'Kesenggol!'); } else if (k === 'bump') { sound.scrape(.7); buzz(30); run?.nerve(-1); if (!yell(e.v, 'senggol', .9)) say(named(e.v) ? `Nyundul ${named(e.v)} dikit` : 'Nyundul dikit.'); } else if (k === 'yell') yell(e.v, e.why, 1); else if (k === 'awas') { const a = $('awas'); a.className = ''; void a.offsetWidth; a.className = e.side < 0 ? 'l' : 'r'; buzz([60, 40, 60, 40, 60]); }
    else if (k === 'crash') clearHold(); else if (k === 'wreck') wreck(e.w); else if (k === 'bill') bill_(); else if (k === 'wake') wake();
    else if (k === 'red') void 0; // no fine: whoever has the green light is the punishment
    else if (k === 'wrong') say(['Lawan arah, Bang!', 'Woi, salah jalur!', 'Awas, lawan arah!'][Math.random() * 3 | 0], 'bad', 2200);
    else if (k === 'snatch') { sound.choke(); buzz([20, 30, 20]); if (performance.now() - hush > 7000) { hush = performance.now(); say('Jangan disentak! Gasnya diurut pelan-pelan.', '', 2400); } }
    else if (k === 'oleng') { buzz([25, 35, 25, 35, 25]); say('Oleng! Kendorkan gas', 'bad', 1900); } else if (k === 'hot') { sound.choke(); say('Mesin kepanasan. Kendorkan gas dulu.', 'bad', 2800); } else if (k === 'cool') say('Mesin sudah adem lagi.');
    else if (k === 'jolt') { sound.thunk(e.k); if (e.k > .5) buzz(10); } else if (k === 'gust') sound.gust(e.side, e.k); else if (k === 'step') sound.step(e.side);
    else if (k === 'ogah') { if (orders.d.money >= 2000) { orders.d.money -= 2000; orders.d.today = Math.max(0, orders.d.today - 2000); hudT = 9; say('Kasih Pak Ogah Rp2.000. "Makasih, Bang!"', '', 2200); sound.coin?.(); } else say('Pak Ogah: "Nggak ada receh? Ya udah, Bang."', '', 2200); }
    else if (k === 'kopi') { say('Kopinya nendang. Pelan... pelan...', '', 1500); sound.under?.(300, 0); setTimeout(() => sound.surface?.(.5), 700); } else if (k === 'say') say(e.t, e.cls || '', e.ms || 2200); else if (k === 'route') hudT = 9;
  },
  takeover() { if (auto && state === 'ride') { auto = false; game.autopilot = false; root.classList.remove('auto'); say('Setang kamu pegang.'); } },
};
let hush = -1e4, mepet = -1e4, loud = -1e4; const shouts = new Shouts(sound);
// somebody in the traffic opens his mouth: one at a time, or nobody understands a word
function yell(v, why, p) { const t = performance.now(); if (!v || v.c === 'bike' || t - loud < 2600 || Math.random() > p) return false; const q = shouts.give(v, why); if (!q) return false; loud = t; say(`${named(v) || q.who}: "${q.t}"`, '', 2100); return true; }
const named = v => v?.ext?.n || v?.mate?.n || '';
// ---- the others. What they call out hangs over their heads, and is read out here when they are behind him or far off
let told = -1e4; function hear(k, who, d) {
  if (k === 'versi') { say('Ada versi baru. Muat ulang halamannya ya.', 'big', 7000); return; } if (k === 'papan') { if (!$('papan').hidden) board_(tab_); return; } if (state !== 'ride' || down) return;
  if (k === 'sapa') { const q = SAPA[d], v = who?.car; if (!q) return; who.say = { t: q.t, u: clock.now() + 3.4 }; if (!v || who.d > 60 || v.f < 2) say(`${who.n}: ${q.t}`, 'talk', 2400); if (v) sound.shout?.(v, q.s + (v.seed < .5 ? 'a' : 'b')); }
  else if (k === 'nisan') { const first = !store.get('hormat', 0); say(who.w === 'rs' ? `Di sini ${who.n} jatuh, masuk rumah sakit di cicilan ke-${who.c + 1}` : `Di sini motor ${who.n} ditarik, cicilan ke-${who.c + 1}`, '', 3000); if (first) setTimeout(() => state === 'ride' && !down && say('Klakson buat hormat', '', 2200), 3100); }
  else if (k === 'hormat') { store.set('hormat', 1); buzz(30); if (run) { run.salute(); ui.key = ''; say(`Hormat buat ${who.n}. Nyali +${Math.round(run.brave * 100)}%`, 'gold', 2600); } else say(`Hormat buat ${who.n}`, 'gold', 2200); }
  else if (k === 'kabar') { if (d.w && who?.S) nisan.add(d); const near = Math.hypot(d.x - game.rider.x, d.z - game.rider.z) < 500; if (!who?.S && d.c < 6 && !near || performance.now() - told < 25000) return; told = performance.now(); say(d.w === 'leasing' ? `Motor ${d.n} ditarik leasing di cicilan ke-${d.c + 1}` : d.w === 'rs' ? `${d.n} masuk rumah sakit di cicilan ke-${d.c + 1}` : d.c >= 12 ? `${d.n} lunas, 12 cicilan kelar!` : '', d.w ? '' : 'gold', 3400); }
}
// held down, the horn opens its mouth: a handful of things to call out, slid to or tapped
let mouth = 0, pickS = -1; const markS = i => { if (i === pickS) return; pickS = i; [...$('sapa').children].forEach((b, k) => b.classList.toggle('on', k === i)); }, shutSapa = () => { clearTimeout(mouth); mouth = 0; pickS = -1; show('sapa', false); }, openSapa = () => { if (state !== 'ride' || down || hp.up) return; const S = $('sapa'); if (!S.firstChild) SAPA.forEach((q, i) => { const b = document.createElement('button'), n = document.createElement('i'); b.type = 'button'; b.setAttribute('role', 'menuitem'); n.textContent = i + 1; b.append(n, q.t); b.onclick = () => callOut(i); S.append(b); }); markS(-1); show('sapa', true); clearTimeout(mouth); mouth = setTimeout(shutSapa, 5000); store.set('sapa', 1); }, callOut = i => { shutSapa(); const q = SAPA[i]; if (!q || state !== 'ride') return; mates.greet(i); say(`Kamu: ${q.t}`, 'talk', 1700); sound.shout?.({ f: .6, g: 0, seed: .4 }, q.s + 'a'); };
// an order never lands on the road: it rings in the phone, and one short line in the sky says so
function job(k, o) {
  if (k === 'chat') { hp.chat(o.who, o.t); if (!hp.up) say(`${o.who}: ${o.t}`, 'talk', 2000 + o.t.length * 50); sound.pop?.(); return; } hudT = 9; guard.did(k);
  if (k === 'tawar') { hp.lines = []; if (hp.up) hp.size(false); else { say('Order masuk, ketuk HP-nya', 'big', 3400); if (lesson === 3) show('coach', true); } sound.order?.(); buzz([80, 60, 80, 60, 160]); }
  else if (k === 'tambah') { sound.pop?.(); buzz(20); } else if (k === 'habis') { if (hp.up) hp.key = ''; }
  else if (k === 'keduluan') { hp.key = ''; if (hp.up) say(`Keduluan ${rider(o.who)}!`, 'bad', 1800); }
  else if (k === 'titipan') { beacon.set(o.two.to, true); folk.leave(o.o.to, o.o); o.two.state = 'to'; folk.wait(o.two.to, o.two); sound.cash?.(4); say(`Masuk ${rp(o.o.net)}. Ada titipan lagi buat ${o.two.to.n}`, 'big', 3800); if (run) save(); }
  else if (k === 'hilang') { folk.board(null); folk.pillion = null; sound.under?.(260, 0); setTimeout(() => sound.surface?.(1.4), 1500); say('Kok boncengannya jadi enteng?', 'bad', 2600); buzz([30, 200, 30]); setTimeout(() => say(o.quote, o.fare ? 'gold' : 'bad', 4200), 2700); }
  else if (k === 'ambil') { beacon.set(o.from, false); folk.wait(o.from, o); sound.found(); if (!hp.up) say(o.type === 'orang' ? `Jemput ${o.who} di ${o.from.n}` : `Ambil di ${o.from.n}`, 'big', 2800); }
  else if (k === 'lewat') { if (!hp.up) say('Order dilewat.'); }
  else if (k === 'naik') { beacon.set(o.to, true); folk.board(o); if (o.type !== 'orang') { o.state = 'to'; folk.wait(o.to, o); } sound.found(); say(o.type === 'orang' ? `${o.who} naik. Antar ke ${o.to.n}` : `${o.item}. Antar ke ${o.to.n}`, 'big', 3000); if (TAG[o.tag] && o.tag !== 'kunti') setTimeout(() => { if (orders.o === o) say(`${TAG[o.tag].n}. ${TAG[o.tag].d}`, '', 2600); }, 3100); }
  else if (k === 'telat') say('Udah lewat dari waktu janji.', 'bad', 2400);
  else if (k === 'gagal') { beacon.set(null); folk.board(null); }
  else if (k === 'batal') { beacon.set(null); folk.board(null); say('Order dibatalkan.'); }
  else if (k === 'selesai') { beacon.set(null); folk.pillion = null; if (!o.ghost) folk.leave(o.to, o); hp.last = { who: o.who, star: o.star, net: o.net }; hp.lines = []; sound.cash?.(o.star); buzz(40); if (!hp.up) { if (!o.ghost) say(o.tag === 'darurat' && o.late ? `Telat. ${o.who} nggak mau bayar` : `${o.who} kasih bintang ${o.star}. Masuk ${rp(o.net)}`, o.net ? 'big' : 'bad', run ? 2600 : 4200); const m = [o.up && `Naik pangkat: ${o.up}`, o.goalHit && 'Target hari ini kelar!'].filter(Boolean).join('. '); if (m) setTimeout(() => say(m, 'big', 3400), 4300); } save(); }
}
// ---- an accident: first only pictures and sound, then the bill
const WHAT = { truck: 'truk', bus: 'bus', moto: 'motor lain', bike: 'pesepeda' }; let down = null;
function wreck(w) {
  guard.did('tabrakan'); hp.down(true); store.set('lanjut', null); body.classList.add('wreck'); clearKeys(); show('coach', false); $('toast').textContent = ''; buzz(w.sev > 1 ? [220, 60, 380, 90, 120] : [90, 40, 120]); const x = w.v ? WHAT[w.v.c] || (w.v.kind === 'angkot' ? 'angkot' : /pick/.test(w.v.kind) ? 'mobil bak' : 'mobil') : '', why = w.v ? `${w.front ? 'Adu banteng sama' : w.end ? 'Nabrak' : 'Kesenggol'} ${x}` : (w.say || 'Jatuh sendiri.').replace(/\.$/, ''); const bill = orders.wreck(w.sev, game.rider), dead = !!bill.dead; fit(); save(); down = { sev: w.sev, busy: 0, dead };
  const P = $('wreck'), dl = P.querySelector('dl'), b = P.querySelector('button'); P.className = w.sev > 2 && !run || dead ? 'dead' : ''; P.querySelector('h2').textContent = run ? dead ? 'Badan habis' : ['', 'Kamu jatuh', 'Kecelakaan parah', 'Nyaris lewat'][w.sev] : ['', 'Kamu jatuh', 'Kecelakaan parah', 'Kamu tewas di tempat'][w.sev]; P.querySelector('p').textContent = `${why}, ${w.kmh} km/jam.${dead ? ' Kamu dibawa ambulans.' : w.sev > 2 && !run ? ' Ambulans datang, tapi sudah telat.' : ''}`; dl.textContent = ''; bill.forEach(([a, c], i) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = typeof c === 'number' ? c < 0 ? '-' + rp(-c) : rp(c) : c; t.style.setProperty('--i', i); d.style.setProperty('--i', i); dl.append(t, d); }); b.style.setProperty('--i', bill.length); b.textContent = dead ? 'Lanjut' : ['', 'Bangun lagi', 'Keluar dari IGD', run ? 'Keluar dari IGD' : 'Mulai dari nol'][w.sev]; b.onclick = wake; clearTimeout(wreck.t); wreck.t = setTimeout(bill_, 16000); }
addEventListener('pointerdown', () => { if (down && !down.shown) game.wreck.skip(); });
function bill_() { clearTimeout(wreck.t); if (!down || down.shown) return; down.shown = 1; show('wreck', true); setTimeout(() => $('wreck').querySelector('button').focus({ preventScroll: true }), 1200);
}
function wake() {
  if (!down || down.busy) return; down.busy = 1; const sev = down.sev, R = game.rider; clearTimeout(wreck.t); game.fadeT = 1; sound.surface(sev > 1 ? 2.4 : 1.2); setTimeout(() => {
    const dead = down.dead; show('wreck', false); body.classList.remove('wreck'); down = null; soon = 1; ui.key = ''; if (dead) { const l = R.line; game.go({ at: l ? [l.edge.id, l.dir, clamp(R.ls + 120, l.a + 30, l.b - 90)] : undefined, keep: 1 }); game.g.post.uHurt.value = 0; run.over('rs'); return; } if (sev < 2) { game.respawn(); return; } const l = R.line || game.city.path.seg.find(g => g.edge)?.line; if (sev > 2 && !run) { orders.start(null); fit(); game.go({ keep: 1 }); say('Hari 1. Motor bekas, dompet kosong.', 'big', 3200); } else { game.go({ at: l ? [l.edge.id, l.dir, clamp((R.line ? R.ls : l.a) + 90, l.a + 30, l.b - 90)] : undefined, keep: 1 }); say(run ? `Jalan lagi. Badan tinggal ${Math.round(run.s.hp)}` : 'Motornya ringsek. Servis di bengkel, atau jalan pelan-pelan.', 'big', 3600); } save(); }, sev > 1 ? 900 : 420);
}
function collect(e) {
  const first = !marks.have.has(e.n), gain = run ? Math.max(5000, Math.round(run.due * .25 / 500) * 500) : 5000; marks.take(e); sound.shine?.() ?? sound.found(); buzz([30, 40, 90]); if (run) run.s.lm.push(e.n); orders.d.money += gain; orders.d.today += gain; save(); hp.key = ''; hudT = 9; const n = marks.have.size;
  say(first && n >= marks.list.length ? `${e.n}. Lengkap, semua landmark BSD sudah kamu datangi!` : first ? `${e.n} terkumpul, ${n} dari ${marks.list.length}. Bonus ${rp(gain)}` : `${e.n}. Bonus ${rp(gain)}`, 'gold', 3600);
}

// ---- what the phone asks of the ride
const act = {
  free(e) { const k = game.city.kerb(e.x, e.z); if (!k) return; orders.g.set(k.line, clamp(k.s, k.line.a + 30, k.line.b - 40)); game.city.relay(game.rider.s); orders.free = e; hp.down(); say(`Diarahkan ke ${e.n}`, 'big', 2400); },
  cancel() { orders.cancel(game.rider); }, sw() { save(); buzz(15); },
};
const phoneUp = v => { if (state === 'ride' && !down) { hp.lift(v); if (!store.get('sebelah', 0) && Math.abs(game.rider.v) > 3) { store.set('sebelah', 1); say('Setang dipegang satu tangan, pelan-pelan.', '', 2600); } } };
function openShop() { $('cash').textContent = `${orders.d.money < 0 ? 'Kamu masih utang' : 'Isi dompet'} ${rp(Math.abs(orders.d.money))}`; const u = $('goods'); u.textContent = ''; for (const q of [...(orders.d.rusak ? [SERVIS] : []), ...SHOP]) { const li = document.createElement('li'), p = document.createElement('p'), b = document.createElement('b'), t = document.createElement('button'), own = orders.has(q.id); b.textContent = q.n; p.append(b, q.d); t.type = 'button'; t.textContent = own ? 'Terpasang' : rp(q.p); t.disabled = own || orders.d.money < q.p; t.onclick = () => { if (orders.buy(q.id)) { sound.cash?.(5); fit(); save(); openShop(); } }; li.append(p, t); u.append(li); } show('halt', false); show('shop', true); $('shopX').focus({ preventScroll: true }); }

// ---------------------------------------------------------------- hands
// one surface takes every finger; where it lands decides what it is: the stick, the pedal, or a look around and a tap on the town
const hold = new Map(), keys = new Set(), kb = { s: 0, g: 0, b: 0 }, PULL = 116; let deck = null, rear = 0; // PULL: how far the thumb has to travel for full throttle
const place = () => { const r = $('deck').getBoundingClientRect(); deck = r.width ? { x: r.left + r.width / 2, y: r.top + r.height * 92 / 240, u: r.width / 240 } : null; };
const clearHold = () => { hold.clear(); $('deck').classList.remove('hold'); }, clearKeys = () => { keys.clear(); clearHold(); };
const pad = $('pad');
pad.addEventListener('pointerdown', e => { if (state !== 'ride') return; e.preventDefault(); if (e.pointerType === 'touch' && !touch) { touch = true; root.classList.add('touch'); } place(); let kind = 'look'; if (deck && touch && !auto) { const dx = (e.clientX - deck.x) / deck.u, dy = (e.clientY - deck.y) / deck.u, r = Math.hypot(dx, dy); if (r < 90) kind = 'stick'; else if (dy > 0 && r < 158 && Math.abs(Math.atan2(dx, dy)) < 1.15) kind = 'brake'; } hold.set(e.pointerId, { kind, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp }); if (kind === 'stick') $('deck').classList.add('hold'); try { pad.setPointerCapture(e.pointerId); } catch { } });
pad.addEventListener('pointermove', e => { const h = hold.get(e.pointerId); if (h) { h.x = e.clientX; h.y = e.clientY; } });
const lift = e => { const h = hold.get(e.pointerId); if (!h) return; hold.delete(e.pointerId); if (h.kind === 'stick') $('deck').classList.remove('hold'); if (h.kind === 'look' && e.type === 'pointerup' && Math.hypot(h.x - h.x0, h.y - h.y0) < 11 && e.timeStamp - h.t < 420) tap(h.x, h.y); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, lift); pad.addEventListener('contextmenu', e => e.preventDefault());
function tap(x, y) { const q = marks.tap(x, y, game.rider); if (!q) return; if (q.ok) collect(q.e); else say(`${q.e.n} masih ${dist(q.d)}. Dekati dulu.`); }

const NS = 'http://www.w3.org/2000/svg', P = (r, a) => [r * Math.sin(a), -r * Math.cos(a)].map(v => v.toFixed(2)).join(' '), arc = (r, a, b) => `M${P(r, a)}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${b > a ? 1 : 0} ${P(r, b)}`, ped = (r0, r1, w) => `M${P(r0, Math.PI - w)}A${r0} ${r0} 0 0 1 ${P(r0, Math.PI + w)}L${P(r1, Math.PI + w * .97)}A${r1} ${r1} 0 0 0 ${P(r1, Math.PI - w * .97)}Z`;
{ const A = 2.12; for (const i of ['trk', 'gas', 'gasG']) $(i).setAttribute('d', arc(86, -A, A)); let t = ''; for (let i = -5; i <= 5; i++) { const a = i / 5 * A; t += `<path d="M${P(93, a)}L${P(i % 5 ? 97 : 100, a)}"/>`; } $('ticks').innerHTML = t; $('pedA').setAttribute('d', ped(97, 143, .86)); $('pedE').setAttribute('d', ped(93, 147, .895)); t = ''; for (let i = -9; i <= 9; i++) if (Math.abs(i) > 2) t += `<path d="M${P(104, Math.PI + i * .083)}L${P(136, Math.PI + i * .083)}"/>`; $('ribs').innerHTML = t; void NS; }
let shown = { g: -1, b: -1, x: 9, y: 9, h: -1 }; function paintDeck(x, y, g, b, back) {
  if (!touch || auto) return; const D = $('deck'), R = game.rider, fine = DEV.safe ? .028 : .008; if (Math.abs(g - shown.g) > fine || (g === 0 && shown.g)) { shown.g = g; const d = `${(g * 50).toFixed(1)} ${(100 - g * 100).toFixed(1)} ${(g * 50).toFixed(1)} 1`; $('gas').style.strokeDasharray = $('gasG').style.strokeDasharray = d; D.classList.toggle('gasOn', g > .015); } if (Math.abs(b - shown.b) > .008) { shown.b = b; $('pedP').setAttribute('d', b > .01 ? ped(97, 97 + 46 * b, .86) : ''); $('pedal').style.transform = `translateY(${(b * 6).toFixed(1)}px)`; }
  if (Math.abs(x - shown.x) + Math.abs(y - shown.y) > fine / 2 || (!x && !y && (shown.x || shown.y))) { shown.x = x; shown.y = y; $('knob').style.transform = `translate(${(x * 48).toFixed(1)}px,${(y * 48).toFixed(1)}px)`; } const h = Math.max(R.heat, R.osc); if (Math.abs(h - shown.h) > .02) { shown.h = h; $('trk').style.stroke = h > .25 ? `rgba(255,${Math.round(150 - 110 * h)},${Math.round(90 - 70 * h)},${(.25 + .7 * h).toFixed(2)})` : ''; }
  D.classList.toggle('brk', game.warn > .5 && b < .15); D.classList.toggle('rev', R.v < .15 && !R.crash); D.classList.toggle('revOn', back > .05); D.classList.toggle('oleng', R.osc > .3);
}
// said once, when it first matters
let still = 0; function hints(dt) { const R = game.rider; still = Math.abs(R.v) < .15 && !R.crash ? still + dt : 0; if (R.v < -.2 && !store.get('mundur', 0)) { store.set('mundur', 1); if (hintOn) { show('coach', false); hintOn = 0; } } if (still > 1.6 && lesson < 0 && R.odo > 30 && !hintOn && !store.get('mundur', 0) && !orders.box && !(game.sig.state(R.line || {})?.c === 'r')) { hintOn = 1; put($('coach'), touch ? 'Tarik stik ke bawah buat mundur pakai kaki' : 'Tahan panah bawah buat mundur pakai kaki'); show('coach', true); } else if (hintOn && R.v > 1) { hintOn = 0; show('coach', false); } } let hintOn = 0;
function readInput(dt) {
  let steer = 0, gas = 0, brake = 0, back = 0, pulled = 0, kx = 0, ky = 0; const z = game.gaze ??= { x: 0, y: 0, on: 0 }; z.on = 0; const cut = (v, d, p) => Math.max(0, (v - d) / (1 - d)) ** p;
  for (const h of hold.values()) { if (h.kind === 'look') { if (Math.hypot(h.x - h.x0, h.y - h.y0) < 9 && !h.far) continue; h.far = 1; const m = Math.min(innerWidth, 520) * .42; z.on = 1; z.x = clamp((h.x - h.x0) / m * 1.3, -1.45, 1.45); z.y = clamp((h.y - h.y0) / m * .5, -.35, .35); continue; } if (!deck) continue; const dx = (h.x - deck.x) / deck.u, dy = (h.y - deck.y) / deck.u; if (h.kind === 'brake') { brake = Math.max(brake, .16 + .84 * clamp((Math.hypot(dx, Math.max(0, dy)) - 92) / 50, 0, 1)); continue; } const up = clamp((-dy - 5) / PULL, 0, 1), dn = clamp((dy - 9) / 46, 0, 1); steer += Math.sign(dx) * cut(Math.min(1, Math.abs(dx) / 52), .07, 1.22); gas = up ** 1.6; pulled = Math.max(pulled, dn); kx = clamp(dx / 56, -1, 1); ky = dn > 0 ? Math.min(1, dy / 56) : -(1 - (1 - up) ** 1.5); const l = Math.hypot(kx, ky); if (l > 1) { kx /= l; ky /= l; } }
  if (keys.has('KeyZ') || keys.has('KeyC')) { z.on = 1; z.x = keys.has('KeyC') ? 1.1 : -1.1; z.y = 0; } const k = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0), sp = k ? 3.4 : 6, up = keys.has('ArrowUp') || keys.has('KeyW'), dn = keys.has('ArrowDown') || keys.has('KeyS') || keys.has('Space'); kb.s += clamp(k - kb.s, -sp * dt, sp * dt); kb.g = clamp(kb.g + (up ? kb.g < .58 ? .85 : .20 : -4) * dt, up ? .10 : 0, 1); kb.b = clamp(kb.b + (dn ? 1.7 : -6) * dt, dn ? .15 : 0, 1);
  const i = game.inp, R = game.rider; pulled = Math.max(pulled ** 1.2, keys.has('Space') ? 0 : kb.b); // pulling back brakes. Once at a stand, let go and pull again to walk the bike backwards
  if (R.v > .15) { rear = 0; } else if (pulled < .03) rear = 1; if (rear && R.v < .15) back = pulled; else brake = Math.max(brake, pulled); if (keys.has('Space')) brake = Math.max(brake, kb.b);
  i.steer = clamp(steer + kb.s, -1, 1); i.brake = brake; i.back = back; i.gas = brake > .02 || back > .02 ? 0 : Math.max(gas, kb.g); paintDeck(kx, ky, R.thr, brake, back); hints(dt);
  if (lesson >= 0) { lessonT += dt; if (lessonT > .8 && LESSON[lesson][2]()) teach(lesson + 1); }
}
const toot = () => { if (state === 'ride') game.horn(); }, H = $('horn'); let held_ = 0, heldT = 0; const under = e => [...$('sapa').children].indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#sapa button')); H.addEventListener('pointerdown', e => { e.preventDefault(); H.classList.add('on'); if (!$('sapa').hidden) { shutSapa(); return; } toot(); clearTimeout(held_); heldT = e.timeStamp; held_ = setTimeout(openSapa, 330); }); H.addEventListener('pointermove', e => { if (!$('sapa').hidden) markS(under(e)); }); H.addEventListener('contextmenu', e => e.preventDefault()); H.addEventListener('pointerup', e => { if (!$('sapa').hidden) { const i = under(e); if (i >= 0) callOut(i); else if (heldT && e.timeStamp - heldT < 300) shutSapa(); } heldT = 0; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) H.addEventListener(t, () => { clearTimeout(held_); H.classList.remove('on'); }); H.addEventListener('click', e => { if (e.detail === 0) toot(); });
const DRIVE = new Set(['KeyZ', 'KeyC', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'ride') { if (hp.up && e.code === 'Escape') hp.down(); else if (!$('sapa').hidden) shutSapa(); else halt(); } else if (!$('shop').hidden) $('shopX').click(); else if (!$('garasi').hidden) $('garasiX').click(); else if (!$('papan').hidden) $('papanX').click(); else if (state === 'pause') resume(); return; }
  if (e.code === 'KeyM' && !e.repeat) { if (hp.up) hp.down(); else phoneUp(); return; }
  if (state === 'ride') { if (DRIVE.has(e.code)) { keys.add(e.code); e.preventDefault(); if (document.activeElement?.closest?.('#hud')) document.activeElement.blur(); } if (e.repeat) return; if (e.code === 'KeyT') { if ($('sapa').hidden) openSapa(); else shutSapa(); return; } if (!$('sapa').hidden) { const i = +(/^Digit([1-9])$/.exec(e.code)?.[1] || 0); if (i && SAPA[i - 1]) { callOut(i - 1); return; } } if (e.code === 'KeyH') toot(); if (e.code === 'Enter' && orders.state === 'tawar') orders.accept(game.rider); const nr = +(/^Digit([1-4])$/.exec(e.code)?.[1] || 0); if (nr && orders.state === 'tawar' && orders.list[nr - 1]) orders.accept(game.rider, orders.list[nr - 1]); if (e.code === 'KeyX' && orders.state === 'tawar') orders.skip(); if (e.code === 'KeyF') { const q = marks.list.filter(m => !m.got && Math.hypot(m.x - game.rider.x, m.z - game.rider.z) < 400).sort((a, b) => Math.hypot(a.x - game.rider.x, a.z - game.rider.z) - Math.hypot(b.x - game.rider.x, b.z - game.rider.z))[0]; if (q) collect(q); } if (e.code === 'KeyL') game.beam = !game.beam; }
  const g = e.target.closest?.('[role=radiogroup]'); if (g && (state === 'menu' || state === 'pause') && /Arrow/.test(e.key)) { e.preventDefault(); const l = [...g.children], i = l.indexOf(document.activeElement), n = l[(i + (/Right|Down/.test(e.key) ? 1 : -1) + l.length) % l.length]; n.click(); n.focus(); }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', clearKeys);

const setSound = on => { sound.set(on); store.set('snd', on); if (state !== 'pause') sound.pause(false); paintMenu(); };
{ const N = $('nama'); N.value = nama; N.onchange = N.onblur = () => { nama = N.value.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || nama; N.value = nama; store.set('nama', nama); }; N.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') N.blur(); }; }
$('garasiB').onclick = () => { show('menu', false); ui.garage(karier, job_, id => { job_ = id; store.set('kerja', id); sound.pop?.(); }); }; $('garasiX').onclick = () => { show('garasi', false); show('menu', true); };
let tab_ = 'hari'; const openBoard = () => { const from = $('over').hidden ? 'menu' : 'over'; show(from, false); show('papan', true); put($('papanK'), `Sekarang ${riders()} ojol di jalan`); $('papanX').onclick = () => { show('papan', false); show(from, true); }; net.board(); board_('hari'); }, board_ = async t => { tab_ = t; const fill = ui.board([['hari', 'Hari ini'], ['semua', 'Sepanjang masa'], ['kini', 'Lagi narik']], t, board_); fill(await rows(t)); }; const hariKe = () => Math.floor(clock.now() / 86400 + 7 / 24), mine = t => { if (t === 'kini') { const s = owed(); return s && $('over').hidden ? { n: nama, c: s.n, o: s.d.today } : null; } const r = store.get(t === 'hari' ? 'hariIni' : 'rekor', null); return r && r.n && (t !== 'hari' || r.day === hariKe()) ? { n: nama, c: r.n, o: r.om } : null; }, rows = async t => mates.rows(t, mine(t)); $('papanB').onclick = openBoard;
$('gfx').onclick = e => { const v = e.target.dataset?.v; if (!v) return; gfx = v; store.set('gfx', v); if (DEV.meek && !DEV.frail && /sedang|tinggi/.test(v) === DEV.safe) { location.reload(); return; } game.gfx(v); paintMenu(); if (!gone) repaint(); rig(); };
$('auto2').onclick = () => { if (!run) auto = !auto; paintMenu(); }; $('snd').onclick = () => setSound(!sound.on); $('start').onclick = () => ride('kredit', !!owed()); $('baru').onclick = e => { const b = e.currentTarget; if (!b.dataset.y) { b.dataset.y = 1; put(b, 'Motor yang sekarang hangus. Yakin?'); setTimeout(() => { delete b.dataset.y; put(b, 'Kredit dari awal'); }, 2600); return; } delete b.dataset.y; put(b, 'Kredit dari awal'); store.set('lanjut', null); ride('kredit'); }; $('santai').onclick = () => ride('santai', !!kept('santai')); $('pause').onclick = halt; $('resume').onclick = resume; $('quit').onclick = quit; $('again').onclick = () => location.reload(); for (const k of ['salin', 'salin2']) $(k).onclick = () => copyNote($(k)); $('hp').onclick = () => phoneUp(); $('shopB').onclick = openShop; $('shopX').onclick = () => { show('shop', false); show('halt', true); $('shopB').focus({ preventScroll: true }); }; $('drop').onclick = () => { orders.cancel(game.rider); resume(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'ride' && !down) halt(); else sound.pause(true); net?.hide(); } else { last = 0; if ((state === 'menu' || down) && sound.ctx && sound.on) sound.pause(false); } });

// ---------------------------------------------------------------- what the rider reads
const ARROW = { on: 'M24 42V9M12 20 24 7l12 13', left: 'M34 42V24H10M20 12 8 24l12 12', right: 'M14 42V24h24M28 12l12 12-12 12', u: 'M36 42V18a11 11 0 0 0-22 0v14M5 24l9 11 9-11', goal: 'M24 43C14 31 11 26 11 19a13 13 0 0 1 26 0c0 7-3 12-13 24ZM24 23v-6', cari: 'M21 34a13 13 0 1 0 0-26 13 13 0 0 0 0 26ZM31 31l11 11' };
let hudT = 9;
// the strip in the sky: the next turn while there is somewhere to go, and the light ahead. Nothing lies over the road
function hud(dt) {
  const R = game.rider; phoneSpot(); hp.paint(dt); if ((hudT += dt) < .12) return; hudT = 0; const G = orders.goal(), F = orders.free, n = $('nav'), b = n.querySelector('b'), s = n.querySelector('span'), icon = k => { const d = ARROW[k]; if ($('navA').getAttribute('d') !== d) $('navA').setAttribute('d', d); }; let on = true;
  if (!G && F && (F.got || (orders.g.goal && orders.g.left(R) < 25))) { orders.free = null; orders.g.set(null); game.city.relay(R.s); } const m = G || orders.free ? manoeuvre(game, orders) || (G && orders.left < 9000 ? { kind: 'on', d: orders.left, n: G.n } : null) : null;
  if (G && orders.box) { icon('goal'); put(b, orders.box === 'pas' ? R.v > .5 ? 'Berhenti di sini' : 'Tunggu sebentar' : 'Minggir ke kiri'); put(s, ''); } else if (G && orders.near !== null && orders.near < 90) { icon('goal'); put(b, dist(Math.max(0, orders.near))); put(s, orders.near < 45 ? 'Rem, sudah dekat' : 'Siap-siap minggir'); } else if (m) { icon(m.kind === 'turn' ? m.a < 0 ? 'left' : 'right' : m.kind); put(b, dist(m.d)); put(s, m.kind === 'goal' ? 'lagi sampai' : m.n.replace('BSD ', '')); } else on = false; show('nav', on);
  const l = R.line, st = l && l.stop !== undefined && l.stop - R.ls < 130 && l.stop - R.ls > -4 && !l.node?.free ? game.sig.state(l) : null, L = $('lamp'); if (st) { L.className = st.c; put(L.lastElementChild, String(Math.max(0, Math.ceil(st.left)))); } L.hidden = !st;
}
function phoneSpot() { const h = $('hp'), q = hp.up ? null : game.phoneRect?.(); if (!q || q.y > innerHeight - 20) { h.style.visibility = 'hidden'; return; } h.style.visibility = ''; $('hud').classList.toggle('dering', orders.state === 'tawar'); h.className = orders.state === 'tawar' ? 'call' : store.get('phone', 0) ? 'seen' : ''; h.style.width = Math.round(q.w) + 'px'; h.style.height = Math.round(q.h) + 'px'; let jx = 0; if (DEV.safe) { const t = game.t, call = orders.state === 'tawar'; h.style.opacity = (call ? .7 + .3 * Math.sin(t * 10) : h.className === 'seen' ? .62 + .2 * Math.sin(t * 2.4) : .7 + .3 * Math.sin(t * 4)).toFixed(2); if (call) jx = 2.5 * Math.sin(t * 38); } h.style.transform = `translate(${(q.x + jx).toFixed(1)}px,${q.y.toFixed(1)}px) rotate(${q.a.toFixed(3)}rad)`; }
// a fast screen asks for 120 pictures a second. Sixty is plenty here, and half the heat. On the very last rung, thirty
let raw = 16.7, rawT = 0, tick = 0, oops = 0, noteT = 0;
function loop(t) {
  requestAnimationFrame(loop); const d = t - rawT; rawT = t; if (d > 0 && d < 40) raw += (d - raw) * .08; if (gone || state === 'dead') { last = 0; return; } const every = DEV.safe ? Math.max(1, Math.ceil((DEV.lv > 1 ? 30 : (DEV.frail || DEV.lv) && !DEV.copy && !guard.log.ok ? 22 : 14) / raw - .12)) : (raw < 9.6 ? 2 : 1) * (DEV.android && game.tier === 0 ? 2 : 1); game.beat = every * raw; if (++tick % every) return;
  if (t - noteT > 2000) { noteT = t; guard.beat(state, { g: game.tier + 1, ev: guard.ev, safe: DEV.safe ? 1 : 0, live: Math.round(alive()) }); if (state === 'ride') guard.lived(alive()); keep(); if (state !== 'pause') jot(); } if (tired()) { renew(); return; }
  if (!last) { last = t; return; } const ms = t - last; last = t; net?.tick(Math.min(ms, 1000) / 1000, state !== 'ride'); if (state === 'pause') return; if (state === 'meja') { sound.rest?.(Math.min(ms, 120) / 1000, game); return; } life += Math.min(ms, 200); const dt = Math.min(ms, 120) / 1000;
  try { if (state === 'ride') { readInput(dt); hud(dt); news(dt); } else if (state === 'menu' && (kiniT += dt) > 1) { kiniT = 0; kini(); } game.frame(dt); game.pace(ms); oops = 0; } catch (e) { trip(e); if (++oops > 90) fail(e); }
}
// what is going on in town, said once when it starts; and the loan's own clock
let kiniT = 0, was_ = 0; function news(dt) {
  if (run && !down) { const st = orders.state; run.s.km += Math.abs(game.rider.v) * dt / 1000; run.step(dt, st === 'antar'); if (state !== 'ride') return; if (st === 'selesai' ? orders.t < 1.7 : st !== 'antar' && st !== 'jemput' || game.rider.v < 1 && st === 'jemput') run.settle(); if (state !== 'ride') return; ui.hud(run, orders); }
  if ((wetT += dt) < 1) return; wetT = 0; const e = eventAt(clock.now()); if ((e?.id ?? -1) !== evt) { evt = e?.id ?? -1; if (e) say(`${e.n}. ${e.d}`, 'gold', 4600); } const r = game.rainT > .35 ? 1 : 0; if (r !== was_) { was_ = r; if (run && r) say('Hujan. Ongkos naik, jalan licin.', '', 2800); }
}
const rider = i => typeof i === 'string' ? i : mates.name(i, clock.now());
const trip = e => { const s = String(e?.message || e || '').slice(0, 160); if (s && guard.log.err !== s) { console.error(e); guard.note(s); } };
addEventListener('error', e => trip(e.error || e.message)); addEventListener('unhandledrejection', e => trip(e.reason));

// ---- the graphics driver can let go of the page, on Android above all. Nothing else is lost by it: wait, load the picture again a notch lighter, carry on
let gone = 0, losses = 0, lostT = 0, ours = false; const repaint = () => { game.g.cut = true; game.g.render(1 / 60); };
function lost(e) {
  e?.preventDefault?.(); if (gone || state === 'dead') return; gone = 1; losses++; if (game && orders) keep(); if (ours = !guard.waking) guard.worse(state === 'load' ? 'grafis putus waktu memuat' : 'grafis putus', game?.tier + 1 || 0, alive()); if (state !== 'load') { jot(); flight.end(`${ours ? 'putus' : 'putus sehabis pindah aplikasi'}${fresh ? `, ${Math.round(alive())} dtk sejak segar` : ''}${e?.statusMessage ? `, ${e.statusMessage}` : ''}`); } if (ours && gfx !== 'auto') { gfx = 'auto'; store.set('gfx', gfx); } if (state === 'ride' && !down) halt(); body.classList.add('gone'); body.classList.remove('live'); pct(.25, 'Grafisnya putus. Lagi dinyalakan ulang'); show('load', true); clearTimeout(lostT); lostT = setTimeout(() => fail(held('grafis putus')), 14000);
}
async function back() {
  if (!gone || state === 'dead') return; clearTimeout(lostT); if (state === 'load') { const u = store.get('ulang', { t: 0, n: 0 }), n = Date.now() - u.t < 12e4 ? u.n + 1 : 1; store.set('ulang', { t: Date.now(), n }); if (n > 3) fail(held('grafis putus waktu memuat')); else location.reload(); return; } if (planned) { await renewed(); return; } if (ours && DEV.android && !DEV.safe) { location.reload(); return; } const gl = game.g.r.getContext(); if (losses > 5) { fail(held('grafis putus terus')); return; } pct(.6, 'Grafisnya putus. Lagi dinyalakan ulang'); await sleep(60);
  try { game.g.again(); if (ours) game.lighter(); else game.size(); await game.g.warm(); pct(.95, 'Grafisnya putus. Lagi dinyalakan ulang'); if (gl.isContextLost()) { lostT = setTimeout(() => fail(held('grafis putus')), 14000); return; } repaint(); } catch (e) { fail(e); return; }
  gone = 0; last = 0; life = 0; log(); body.classList.remove('gone'); body.classList.add('live'); show('load', false); paintMenu(); if (state === 'pause') { rig(); $('resume').focus({ preventScroll: true }); } say(ours ? 'Gambarnya balik lagi. Grafis aku ringankan.' : 'Gambarnya balik lagi.', '', 3600);
}

// ---- the last rung: the graphics are let go and opened afresh on purpose, at a standstill, before the driver drops them in its own way. This costs a few seconds, the other costs two minutes
let life = 0, fresh = 0, planned = 0; const alive = () => life / 1000, T00 = performance.now(); // life: how long these graphics have really been drawing
let soon = 0; // a moment when nobody minds a short wait: setting out, or getting up again
const tired = () => { if (gone || planned || !DEV.safe) return false; const k = alive() / guard.span, v = Math.abs(game.rider.v); if (state === 'menu') return k > 2.5; if (state === 'meja') return k > .35; /* he is reading cards: the best moment there is */ if (state !== 'ride' || down || game.rider.crash) return false; if (v > 1) soon = 0; return k > (soon ? .4 : 1) && (v < .3 || (guard.log.min > 0 && k > 1.5)); };
async function renew() {
  const x = game.g.r.getContext().getExtension('WEBGL_lose_context'); if (!x) { life = 0; return; } keep(); planned = gone = 1; fresh++; clearKeys(); pct(.2, 'Isi bensin sebentar'); body.classList.add('gone'); body.classList.remove('live'); show('load', true); sound.pause(true); await sleep(60); x.loseContext(); lostT = setTimeout(() => fail(held('grafis putus')), 14000); await sleep(200); try { x.restoreContext(); } catch { }
}
async function renewed() {
  clearTimeout(lostT); await sleep(60); const gl = game.g.r.getContext(); try { game.g.again(); game.size(); await game.g.warm(k => pct(.3 + .65 * k, 'Isi bensin sebentar')); if (gl.isContextLost()) throw held('grafis putus'); if (state === 'ride') game.rider.v = Math.min(game.rider.v, 2); repaint(); } catch (e) { fail(e.held ? e : held('grafis putus')); return; }
  planned = 0; gone = 0; last = 0; soon = 0; life = 0; body.classList.remove('gone'); body.classList.add('live'); show('load', false); if (state === 'ride' && sound.on) sound.pause(false);
}
// what the last rides looked like from the inside
const log = () => flight.open({ px: `${game.g.W}x${game.g.H}` }), jot = () => { if (!game?.g?.r) return; const I = game.g.r.info.render, l = game.rider.line; flight.tick({ s: (performance.now() - T00) / 1000, f: game.g.frame, d: I.calls, v: I.triangles, hz: Math.round(1000 / raw), kmh: Math.round(Math.abs(game.rider.v) * 3.6), at: l ? `${l.edge.id} ${Math.round(game.rider.ls)}` : state, new: fresh }); };
async function copyNote(b) {
  const j = guard.log, t = flight.text(j.n ? `Putus ${j.n} kali, terakhir ${j.why || '?'} di detik ${j.sec || '?'}, grafis ${j.g || '?'}${j.min ? `, paling singkat ${j.min} dtk` : ''}${j.err ? `. ${j.err}` : ''}` : '' + (net?.on ? `Tersambung ke ${net.kota}, ${net.H.size + 1} orang, ${Math.round(net.rtt)} md, terkirim ${net.sent || 0}` : '')); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { }
  if (!ok) { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01'; body.append(a); a.focus({ preventScroll: true }); a.select(); a.setSelectionRange(0, t.length); try { ok = document.execCommand('copy'); } catch { } a.remove(); }
  if (ok) { put(b, 'Tersalin'); setTimeout(() => put(b, 'Salin catatan'), 2200); return; } const c = b.nextElementSibling; c.value = t; c.hidden = false; c.focus({ preventScroll: true }); c.select(); put(b, 'Tahan teksnya buat menyalin');
}

const held = t => Object.assign(new Error(t), { held: true });
// a browser refuses 3D to a page for about two minutes once its picture has gone twice. So it is asked again every few seconds, and the ride carries on where it was
function wait() { const t0 = Date.now(), p = $('tahan'), tick = () => { const s = Math.round((Date.now() - t0) / 1000), l = Math.max(0, 125 - s); put(p, l ? `Dicoba lagi sendiri, paling lama ${l > 59 ? `${Math.floor(l / 60)} menit ` : ''}${l % 60} detik lagi` : 'Masih ditahan. Tutup Chrome dari daftar aplikasi, lalu buka lagi gamenya.'); if (s > 3 && s % 5 === 0 && $('sorry').querySelector('.note').hidden && canGL()) { location.reload(); return; } setTimeout(tick, 1000); }; show('tahan', true); tick(); }
function fail(e) {
  console.error(e); const s = String(e?.message || e), was = state; if (was === 'load' && !e?.held && /fetch|network|\b[45]\d\d\b|gambar/i.test(s) && window.MUAT?.()) return; state = 'dead'; net?.shut(0); sound.pause?.(true); body.classList.remove('gone'); for (const k of ['load', 'menu', 'hud', 'halt', 'shop', 'phone', 'wreck', 'angsur', 'over', 'garasi', 'papan']) show(k, false); if (!/putus/.test(s)) guard.note(s.slice(0, 160));
  $('why').textContent = e?.held ? 'Grafis HP kamu putus, jadi browser menahan 3D di halaman ini sebentar. Gamenya nyala lagi sendiri dengan grafis paling ringan, dan kamu lanjut dari tempat tadi.' : /webgl|context/i.test(s) ? 'Browser ini nggak bisa menampilkan 3D sekarang. Tutup browsernya sampai hilang dari daftar aplikasi, lalu buka lagi. Kalau masih begini, coba Chrome atau Safari versi baru.' : was === 'load' && /fetch|network|load|\b[45]\d\d\b|gambar/i.test(s) ? 'Ada berkas yang gagal dimuat. Cek sinyal, lalu muat ulang.' : 'Ada yang macet di gamenya. Muat ulang ya.';
  $('tech').textContent = [s.slice(0, 160), DEV.gpu, DEV.chrome ? `Chrome ${DEV.chrome}` : '', (losses || guard.log.n) && `putus ${losses || guard.log.n} kali`, guard.log.sec && `detik ${guard.log.sec}`, guard.log.g && `grafis ${guard.log.g}`, guard.log.ev && `habis ${guard.log.ev}`].filter(Boolean).join(', '); show('sorry', true); if (e?.held) wait();
}
const pct = (p, t) => { const bar = document.querySelector('.gauge'); bar.firstElementChild.style.transform = `rotate(${-72 + 144 * p}deg)`; bar.setAttribute('aria-valuenow', Math.round(p * 100)); $('loadText').textContent = t || (p < .93 ? `Isi bensin dulu, ${Math.round(p * 100)}%` : 'Selah motornya'); };
async function boot() {
  if (window.OUTER) return; // only the frame around the game, see index.html
  try {
    guard.open();
    if (!window.WebGL2RenderingContext) throw new Error('WebGL2 tidak ada'); const cv = DEV.android ? document.createElement('canvas') : $('view'); openGL(cv); root.classList.toggle('safe', DEV.safe); root.classList.toggle('salin', DEV.copy); if (!DEV.copy && cv !== $('view')) { cv.id = 'view'; cv.setAttribute('aria-label', $('view').getAttribute('aria-label')); $('view').replaceWith(cv); } cv.addEventListener('webglcontextlost', lost); cv.addEventListener('webglcontextrestored', back); await Promise.allSettled([document.fonts?.load('800 40px Overpass'), document.fonts?.load('600 40px Overpass')]); const raw = await loadAssets(p => pct(p * .88)); await sleep(30); const A = await prepare(raw, () => sleep(0)); pct(.92); await sleep(30);
    sound.on = store.get('snd', true); if (gone) return; { let k = .92; game = await Game.make($('view'), A, hooks, async () => { pct(k = Math.min(.96, k + .005)); guard.beat('bangun kota'); await sleep(DEV.android ? 16 : 0); }); } pct(.96); await sleep(30); orders = new Orders(game.city, store.get('job', null), job); ui = new RunUI({ store, sound, buzz, say, done: next }); beacon = new Beacon(game.g, game.city); marks = new Marks(game.g, game.city, store.get('marks', [])); game.orders = orders; game.marks = marks; game.add({ step: (dt, R, g) => orders.step(dt, R, g), draw: (R, dt, g) => { beacon.draw(R, dt, orders); marks.draw(R, dt, g); } }); game.phone = (ph, g) => drawPhone(ph, g, orders, marks); folk = game.folk = game.add(new People(game.g, game.city, A.people, game.traffic, game.city.crossings)); game.works = game.add(new Works(game.g, game.city, folk)); game.wreck = new Crash(game.g, game.city, game.traffic, folk, A); game.life = game.add(new Life(game.g, game.city, folk, game.traffic, orders.P)); mates = game.mates = game.traffic.mates = game.add(new Mates(game, orders)); orders.mates = () => mates.close(); net = new Online({ game, orders, mates, store, hear, run: () => run, me: () => ({ n: nama, j: run ? run.s.job : 'baru', b: run ? run.s.bike : 'bebek', c: run ? run.s.n : 0, o: run ? Math.round(run.s.d.today) : 0 }) }); mates.hear = hear; game.add(net); nisan = game.add(new Nisan(game, mates, net)); nisan.hear = hear; hp = new Hp({ peers: () => mates.near, game, orders, marks, land: raw['bsdland.webp'], say, sound, buzz, store, act });
    if (guard.prev && gfx !== 'auto') { gfx = 'auto'; store.set('gfx', gfx); } game.gfx(gfx); pct(.98); guard.beat('siapkan grafis'); await sleep(30); game.go({ mode: 'menu', at: SPOTS[0] }); await game.g.warm(k => { pct(.98 + .02 * k, `Selah motornya, ${Math.round(k * 100)}%`); guard.beat('siapkan grafis'); }); if (gone) return; game.frame(1 / 60); await sleep(20); game.frame(1 / 60); pct(1); state = 'menu'; life = 0; try { sessionStorage.removeItem('ojol.muat'); } catch { } log(); paintMenu(); show('load', false); show('menu', true); body.classList.add('live'); guard.beat('menu'); if (!touch) $('start').focus({ preventScroll: true }); if (guard.prev && DEV.android) say('Tadi gamenya mati mendadak. Grafis aku ringankan.', '', 4600);
    let rsz = 0; addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { if (!gone) game.size(); if (hp.up) { hp.map.size(); hp.map.draw(); } }, 130); }); requestAnimationFrame(loop);
    net.board(); window.pantura = { game, orders, mates, net, nisan, marks, hp, beacon, ui, karier, get run() { return run; }, table, next, news, fit, ride, halt, resume, hud, readInput, collect, keep, kept, state: () => state, setAuto(v) { auto = v; game.autopilot = v; root.classList.toggle('auto', v); } };
  } catch (e) { if (!gone) fail(e); }
}
boot();
