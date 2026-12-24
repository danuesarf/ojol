// What one sees and presses in a fight: four buttons under the right thumb, two thin lines for himself, two over the head of everybody he has to do with. Nothing lies over the street longer than it has to.
import { V3, clamp } from './gfx.js';

const svg = p => `<svg viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`, TOMBOL = [
  ['pukul', 'Pukul', '<path d="M12 21.500V16a4 4 0 0 1 8 0v-1.500a4 4 0 0 1 8 0V16a4 4 0 0 1 8 0v11c0 8-4.500 13-12 13h-3c-5.500 0-9-3.500-11-8.500L7.500 27c-1.200-3.500 3.600-5.300 5.200-2l2.300 4"/><path d="M20 16v7M28 16v7M15 29h8.500a4 4 0 0 0 0-6H12"/>'],
  ['tendang', 'Tendang', '<path d="M10 7v14.500L18.500 29 14 42M24 7v11l16 5.500 3.500-7M18.500 29l8-4"/><path d="m37.500 15.500 7 2.500"/>'],
  ['tangkis', 'Tangkis', '<path d="M24 5.500 40 11v12c0 9.500-6.500 16-16 20C14.500 39 8 32.500 8 23V11Z"/><path d="m16 24 6 6 11-12"/>'],
  ['hindar', 'Hindar', '<path d="M41 24H15M23 14 13 24l10 10"/><path d="M33 10h8M35 38h6"/>'],
], NAMA = { matel1: 'Bang Jaket', matel2: 'Bang Kotak', matel3: 'Bos Gempal' };
const KUNCI = { KeyJ: 'pukul', KeyK: 'tendang', KeyE: 'tangkis', KeyL: 'tangkis', Space: 'hindar', KeyQ: 'hindar' };
export { NAMA };
export class LagaUI {
  // o: kaki, game, say, buzz, sound, touch(), lari(on), pilih(what)
  constructor(o) {
    Object.assign(this, o); const L = this.G = this.kaki.laga, D = this.D = document.createElement('div'); D.id = 'laga'; D.hidden = true; D.innerHTML = TOMBOL.map(([k, n, p]) => `<button class="bulat lg-${k}" data-k="${k}" type="button" aria-label="${n}">${svg(p)}<b>${n}</b></button>`).join('') + '<div id="lgAku"><i></i><u></u><span></span></div><div id="lgKom"></div><p id="lgAjar" hidden></p>'; document.getElementById('hud').append(D); this.B = {}; for (const b of D.querySelectorAll('button')) { const k = b.dataset.k; this.B[k] = b; b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('pointerdown', e => { e.preventDefault(); this.turun(k); try { b.setPointerCapture(e.pointerId); } catch { } }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => this.naik(k)); }
    this.aku = D.querySelector('#lgAku'); this.kom = D.querySelector('#lgKom'); this.ajarP = D.querySelector('#lgAjar'); this.M = []; this.v = V3(); this.n = 0; this.hpS = 1; this.P = document.createElement('section'); this.P.id = 'lgPilih'; this.P.hidden = true; document.getElementById('hud').append(this.P); this.kaki.buzz = this.buzz; this.kaki.lagaUI = (a, m) => this.pesan(a, m); void L;
  }
  turun(k) { const G = this.kaki.laga; if (!G?.on || !this.P.hidden) return; this.B[k].classList.add('tahan'); G.tekan(k); this.buzz(6); clearTimeout(this.tb); if (k === 'pukul') this.tb = setTimeout(() => { G.tekan('berat'); }, 260); if (k === 'hindar') this.lari(true); }
  naik(k) { this.B[k].classList.remove('tahan'); if (k === 'pukul') clearTimeout(this.tb); if (k === 'tangkis') this.kaki.laga?.lepasB('tangkis'); if (k === 'hindar') this.lari(false); }
  // the same with a keyboard and a mouse
  klik(b) { const k = b === 0 ? 'pukul' : b === 2 ? 'tendang' : b === 1 ? 'tangkis' : ''; if (k) this.turun(k); }
  lepasK(b) { if (!this.kaki.laga?.on) return; const k = b === 0 ? 'pukul' : b === 2 ? 'tendang' : b === 1 ? 'tangkis' : ''; if (k) this.naik(k); }
  tombol(c) { if (!this.kaki.laga?.sibuk) return false; const k = KUNCI[c]; if (!k) return false; this.turun(k); return true; }
  lepas(c) { if (!this.kaki.laga?.on) return; const k = KUNCI[c]; if (k) this.naik(k); }
  // told by the fight itself
  pesan(a, m) { this.akhirP = a; if (a === 'oleng') this.kata(m, 'Oleng! Habisin', 2.4, 'emas'); else if (a === 'tangkis') this.kata(null, 'Pas!', .7, 'emas'); else if (a === 'elak') this.kata(null, 'Ngelak!', .9, 'biru'); this.bila?.(a, m); }
  kata(m, t, s, c) { const p = document.createElement('p'); p.textContent = t; p.className = 'lgT ' + c; this.D.append(p); const q = { p, m, t: s }; (this.T_ ??= []).push(q); }
  taruh(e, x, y, z, up) { const C = this.game.g.cam, O = this.game.city.origin, v = this.v.set(x - O.x, y - O.y + up, z - O.z).project(C); if (v.z > 1 || Math.abs(v.x) > 1.15) { e.style.opacity = 0; return false; } e.style.opacity = 1; e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${(clamp((1 - v.y) / 2, .06, .95) * innerHeight).toFixed(1)}px)`; return true; }

  // a few words and a few buttons, while the picture goes on behind them. L: [what, label, big]
  tanya(judul, teks, L) { const P = this.P; P.textContent = ''; const h = document.createElement('strong'), p = document.createElement('span'), d = document.createElement('div'); h.textContent = judul; p.textContent = teks; for (const [k, n, g] of L) { const b = document.createElement('button'); b.type = 'button'; b.className = g ? 'go' : 'plain'; b.textContent = n; b.onclick = () => { P.hidden = true; document.body.classList.remove('tanya'); this.buzz(12); this.pilih?.(k); }; d.append(b); } P.append(h); if (teks) P.append(p); P.append(d); P.hidden = false; document.body.classList.add('tanya'); if (!this.touch()) { try { document.exitPointerLock?.(); } catch { } setTimeout(() => d.firstChild?.focus({ preventScroll: true }), 60); } }
  tutup() { this.P.hidden = true; document.body.classList.remove('tanya'); }
  ajar(t) { const p = this.ajarP; if (!t) { p.hidden = true; return; } if (p.textContent !== t) p.textContent = t; p.hidden = false; }

  // every picture, after it has been drawn
  frame(dt) {
    const G = this.kaki.laga, on = !!G?.on && !G.damai && this.kaki.on; if (on !== this.ada) { this.ada = on; this.D.hidden = !on; document.body.classList.toggle('laga', on); if (!on) { for (const m of this.M) m.e.remove(); this.M = []; for (const q of this.T_ || []) q.p.remove(); this.T_ = []; this.hpS = 1; for (const k in this.B) this.B[k].classList.remove('tahan'); this.ajar(''); } } if (!on) return;
    const hp = clamp(G.hp / G.hpM, 0, 1), sm = clamp(G.seim / 100, 0, 1); this.hpS += (hp - this.hpS) * (1 - Math.exp(-dt * 3)); const A = this.aku.style; A.setProperty('--h', hp.toFixed(3)); A.setProperty('--s', this.hpS.toFixed(3)); A.setProperty('--m', sm.toFixed(3)); this.aku.classList.toggle('gawat', hp < .3); this.aku.classList.toggle('lemah', sm < .3); const kb = G.kombo > 1 ? G.kombo + ' kombo' : ''; if (this.kom.textContent !== kb) { this.kom.textContent = kb; this.kom.classList.remove('pop'); void this.kom.offsetWidth; if (kb) this.kom.classList.add('pop'); }
    for (const m of G.L_) if (!this.M.some(q => q.m === m)) { const e = document.createElement('div'); e.className = 'lgM'; e.innerHTML = '<i></i><u></u>'; this.D.append(e); this.M.push({ m, e, s: 1 }); }
    this.M = this.M.filter(q => { const m = q.m; if (!G.L_.includes(m) || m.st === 'ko' || m.st === 'kabur') { q.e.remove(); return false; } const h = clamp(m.hp / m.s.hp, 0, 1); q.s += (h - q.s) * (1 - Math.exp(-dt * 3)); const st = q.e.style; st.setProperty('--h', h.toFixed(3)); st.setProperty('--s', q.s.toFixed(3)); st.setProperty('--m', clamp(1 - m.seim / m.s.seim, 0, 1).toFixed(3)); q.e.classList.toggle('sasaran', m === G.target); q.e.classList.toggle('merah', !!m.merah); const P = m.p, y = P.y + (P.rebah ? .55 : (P.P.P[5].y + .34) * P.sc); this.taruh(q.e, P.x, y, P.z, 0); return true; });
    this.T_ = (this.T_ || []).filter(q => { q.t -= dt; if (q.t <= 0 || q.m && q.m.st !== 'oleng') { q.p.remove(); return false; } const P = q.m ? q.m.p : G.aku; this.taruh(q.p, q.m ? P.x : this.kaki.x, (q.m ? P.y : this.kaki.y) + (q.m ? 2.18 : 2.05), q.m ? P.z : this.kaki.z, 0); return true; });
  }
}
