// The bag: what he carries into a fight, what the smith can make out of what he has won, and what each of them can do
import { h } from './runui.js';
import { PUSAKA, TAJAM } from './tas.js';

export const IKON = {
  helm: '<path d="M8.500 29c0-11.500 6.500-19.500 16-19.500 8.500 0 15 6.500 15 15.500v4.500c0 5-3.500 8.500-8 8.500H17c-5 0-8.500-3.500-8.500-9Z"/><path d="M39.500 22H27c-3.500 0-5.500 1.800-5.500 4.500S23.500 31 27 31h12"/><path d="M17 38c0 3.800 3 5.500 8 5.500"/>',
  trisula: '<path d="M24 45V6M19.800 10.500 24 4.500l4.200 6"/><path d="M11 9v6.500C11 22 16 25 24 25s13-3 13-9.500V9"/><path d="M7.500 12.500 11 7.500l3.500 5M33.500 12.500l3.500-5 3.500 5M19.500 31h9"/>',
  cakra: '<circle cx="24" cy="24" r="10.500"/><circle cx="24" cy="24" r="4.500"/><path d="M24 13.500c-1.500-4 .5-7 4-8.500-.5 3.500 1 5 3.500 11M34.500 24c4-1.500 7 .5 8.500 4-3.500-.5-5 1-11 3.500M24 34.500c1.500 4-.5 7-4 8.500.5-3.500-1-5-3.500-11M13.500 24c-4 1.500-7-.5-8.500-4 3.500.5 5-1 11-3.500"/>',
  surya: '<circle cx="24" cy="24" r="8.500"/><path d="M24 4.500v6M24 37.500v6M4.500 24h6M37.500 24h6M10.200 10.200l4.300 4.300M33.500 33.500l4.300 4.300M37.800 10.200l-4.300 4.300M14.500 33.500l-4.300 4.300"/>',
  air: '<path d="M24 5C17.500 13.500 11.500 19.500 11.500 28a12.500 12.500 0 0 0 25 0C36.500 19.500 30.500 13.500 24 5Z"/><path d="M29.800 29.500a6 6 0 1 1-6-6.200c2.800 0 4.300 1.900 4.300 3.800s-1.300 3.100-3.100 3.100"/>',
};
// what to press for what; the second word is for a keyboard and a mouse
const CARA = {
  helm: [['Pukul', 'Klik kiri', 'Sabet, gebuk, angkat, gasing, banting'], ['Tahan Pukul', 'Tahan klik kiri', 'Gasing muter'], ['Lempar', 'F', 'Lempar helmnya, terus kamu muncul di sana']],
  trisula: [['Pukul', 'Klik kiri', 'Tusuk, sabet, putar. Tiga rangkaian, nyambung terus'], ['Tahan Pukul', 'Tahan klik kiri', 'Loncat, hantam ke tanah, airnya muncrat'], ['Tendang', 'Klik kanan', 'Cungkil ke udara, atau putar balik'], ['Lempar', 'F', 'Lempar trisulanya, terus kamu muncul di sana'], ['Sakti', 'G', 'Pusaran. Siap begitu lingkarannya penuh']],
  cakra: [['Pukul', 'Klik kiri', 'Cakranya jalan sendiri ngikutin tangan. Tiga rangkaian, nyambung terus'], ['Tahan Pukul', 'Tahan klik kiri', 'Loncat, hantam ke tanah, apinya nyembur berbaris'], ['Tendang', 'Klik kanan', 'Belah dari bawah, atau putar terus tendang ke depan'], ['Lempar', 'F', 'Lempar jauh, dia balik sendiri sambil nyeret musuh'], ['Sakti', 'G', 'Gerhana. Siap begitu lingkarannya penuh']],
};
export const potret = k => { const i = h('i', 'foto senjata'); i.style.setProperty('--i', Math.max(0, ['helm', 'trisula', 'air', 'cakra', 'surya'].indexOf(k))); return i; };
export const cara = (k, touch) => h('dl', 'cara', ...CARA[k].flatMap(([a, b, t]) => [h('dt', '', touch ? a : b), h('dd', '', t)]));

export class TasUI {
  // o: tas, touch(), sound, buzz, lawan(who)
  constructor(o) { Object.assign(this, o); this.B = document.getElementById('tas'); }
  buka() { this.B.hidden = false; this.isi(); this.B.querySelector('.body').scrollTop = 0; }
  isi() {
    const T = this.tas, touch = this.touch(), L = [h('div', 'kartu motor senjata', potret('helm'), h('span', '', h('b', '', 'Helm'), 'Selalu kamu bawa, nggak bisa hilang')), cara('helm', touch)];
    for (const [u, P] of Object.entries(PUSAKA)) {
      const lv = T.lv(u), n = T.mustika(u), bawa = T.p === u, B = []; if (!lv && !n) { const b = h('button', 'go', `Lawan ${P.siapa}`); b.onclick = () => this.lawan(P.jawara); B.push(b); }
      if (n && lv < TAJAM) { const b = h('button', lv ? 'plain' : 'go', lv ? `Asah pakai 1 ${P.mustika}` : `Tuker jadi ${P.nama}`); b.onclick = () => { if (!T.tuker(u)) return; this.sound.found?.(); this.buzz([20, 40, 60]); this.isi(); }; B.push(b); }
      if (lv) { const b = h('button', bawa ? 'plain' : 'go', bawa ? 'Tinggal di rumah' : 'Bawa'); b.onclick = () => { T.pakai(u); this.sound.pop?.(); this.isi(); }; B.unshift(b); }
      const batu = n && !lv, ket = lv ? `${bawa ? 'Kamu bawa. ' : ''}Ketajaman ${lv} dari ${TAJAM}${n ? `, punya ${n} ${P.mustika}` : ''}` : n ? `Empu bisa nempa ini jadi ${P.nama}` : `Kalahin ${P.siapa} buat dapat ${P.mustika}`;
      L.push(h('div', `kartu motor senjata${lv ? bawa ? ' dibawa' : '' : batu ? '' : ' belum'}`, potret(batu ? u : P.id), h('span', '', h('b', '', batu ? P.mustika : P.nama), ket)), lv ? cara(P.id, touch) : null, h('div', 'pair', ...B));
    }
    L.push(h('p', 'hint', 'Jawara lain nyusul, masing-masing bawa senjata sama jurusnya sendiri.')); this.B.querySelector('.body').replaceChildren(...L.filter(Boolean));
  }
}
