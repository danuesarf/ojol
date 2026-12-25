// What he has won off the champions, and what he got for it. A piece of one of them is traded with the smith for the weapon it belongs to; every further piece makes that weapon keener
export const PUSAKA = { air: { id: 'trisula', jawara: 'jawara_air', nama: 'Trisula', mustika: 'Mustika Air', siapa: 'Pawang Hujan', warna: '#7fd4ff', sakti: 'Pusaran' },
  surya: { id: 'cakra', jawara: 'jawara_surya', nama: 'Cakra', mustika: 'Mustika Surya', siapa: 'Dalang Gerhana', warna: '#ffb648', sakti: 'Gerhana' } };
export const TAJAM = 5; // as keen as it gets
export class Tas {
  constructor(store) { this.store = store; const d = store.get('tas', null) || {}; this.m = d.m || {}; this.s = d.s || {}; this.p = d.p && this.s[d.p] ? d.p : ''; }
  simpan() { this.store.set('tas', { m: this.m, s: this.s, p: this.p }); }
  // u: which element. How many pieces he has of it, and how keen the weapon is (0: he has not got it)
  mustika(u) { return this.m[u] || 0; }
  lv(u) { return this.s[u] || 0; }
  dapat(u, n = 1) { this.m[u] = this.mustika(u) + n; this.simpan(); }
  // the smith: the weapon itself for the first one, a keener edge for the next
  tuker(u) { if (!this.mustika(u) || this.lv(u) >= TAJAM) return 0; this.m[u]--; this.s[u] = this.lv(u) + 1; if (this.s[u] === 1) this.p = u; this.simpan(); return this.s[u]; }
  // the one he takes along besides the helmet. Asked for once more it stays at home
  pakai(u) { this.p = this.p === u || !this.lv(u) ? '' : u; this.simpan(); return this.p; }
  // something lies there that could be traded
  get ada() { return Object.keys(PUSAKA).some(u => this.mustika(u) && this.lv(u) < TAJAM); }
  get kuat() { return 1.55 * (1 + .12 * (this.lv(this.p) - 1)); }
}
