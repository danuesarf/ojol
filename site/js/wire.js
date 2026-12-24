// What goes over the line between the phones. A rider's whereabouts fit in eighteen bytes: where, which way, how fast, and what he is doing. Everybody carries him
// on from there in the same way, so his own phone only has to speak up when he does something the others would not have guessed.
export const VERSI = 4, SIZE = 18, CAR = 18; // bytes for a rider, bytes for a car. The server uses this file too: change any of it, and older pages are asked to load again
const EDGE = 80000, TURN = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => a - TURN * Math.round(a / TURN);
export const F = { orang: 1, barang: 2, rem: 4, jatuh: 8, pergi: 16, tun: 32, kiri: 64, kaki: 128 }; // somebody on the back, a box on the back, braking, lying on the road, not at the bars, down in the tunnel, fell to the left, off his bike and walking

// t: seconds on the clock everybody shares, x z: metres, th: heading, v: m/s, w: how fast it turns, a: how fast it gathers speed, lean, f: flags
export function pack(q, b = new Uint8Array(SIZE), at = 0) {
  const u3 = (i, x) => { const n = clamp(Math.round((x + EDGE) * 100), 0, 0xffffff); b[at + i] = n & 255; b[at + i + 1] = n >> 8 & 255; b[at + i + 2] = n >> 16; }, i2 = (i, x) => { const n = clamp(Math.round(x), -32767, 32767) & 0xffff; b[at + i] = n & 255; b[at + i + 1] = n >> 8; };
  const t = Math.round(q.t * 1000) % 65536; b[at] = 1; b[at + 1] = t & 255; b[at + 2] = t >> 8; u3(3, q.x); u3(6, q.z); i2(9, wrap(q.th) / TURN * 65534); i2(11, q.v * 500); i2(13, q.w * 4000); b[at + 15] = clamp(Math.round(q.a * 12), -127, 127) & 255; b[at + 16] = clamp(Math.round(q.lean * 90), -127, 127) & 255; b[at + 17] = q.f & 255; return b;
}
// now: the clock on this side, for the part of the time that was left out
export function unpack(b, at, now) {
  const i2 = i => { const n = b[at + i] | b[at + i + 1] << 8; return n > 32767 ? n - 65536 : n; }, i1 = i => b[at + i] > 127 ? b[at + i] - 256 : b[at + i], u3 = i => (b[at + i] | b[at + i + 1] << 8 | b[at + i + 2] << 16) / 100 - EDGE;
  const ms = Math.round(now * 1000), d = ((b[at + 1] | b[at + 2] << 8) - ms % 65536 + 98304) % 65536 - 32768; return { i: b[at], t: (ms + d) / 1000, x: u3(3), z: u3(6), th: i2(9) / 65534 * TURN, v: i2(11) / 500, w: i2(13) / 4000, a: i1(15) / 12, lean: i1(16) / 90, f: b[at + 17] };
}
// where he will have got to by now: the pull on the throttle lasts a second, the turn a little less, and after four seconds of silence nobody guesses any further
export function ahead(s, now, o = {}) {
  const t = clamp(now - s.t, 0, 4), T1 = .9, run = q => { const T = Math.min(q, 1), v1 = s.v + s.a * T; if (s.v > 0 && s.a < 0 && v1 < 0) return s.v * s.v / (-2 * s.a); return s.v * T + .5 * s.a * T * T + (q > 1 ? (s.v < 0 ? s.v : Math.max(0, v1)) * (q - T) : 0); };
  const t1 = Math.min(t, T1), d1 = run(t1), m1 = s.th + s.w * t1 / 2; o.x = s.x + Math.sin(m1) * d1; o.z = s.z - Math.cos(m1) * d1; o.th = s.th + s.w * t1; if (t > T1) { const d2 = run(t) - d1; o.x += Math.sin(o.th) * d2; o.z -= Math.cos(o.th) * d2; }
  const v = s.v + s.a * Math.min(t, 1); o.v = s.v > 0 ? Math.max(0, v) : s.v; if (now - s.t > 4) o.v = 0; return o;
}
// Cars and motorbikes in the traffic. Each is driven by one phone, the one of the rider next to it; the others are told where it is (bareng.js).
// i: its number, k: what it is (63: gone), u: the throw of the dice that made it, f: what it is doing, e: how often it changed hands, ln: lane, l: which road, w: which way out of it,
// arc: already on that way, back: against the traffic, s d: metres along and across, D: where across it is heading for, v a: speed and pull, y: how far it stands askew, c: as fast as it cares to go, or how long it still stands there
export const G = { rem: 1, kiri: 2, kanan: 4, hazard: 8, diam: 16, lepas: 32, kosong: 64, bebas: 128 }; // brake, signals, hazard lights, standing at the kerb, run into and sliding, nobody on it, free: whoever is near may have it
export function packCar(q, b, at) {
  const i1 = (i, x) => { b[at + i] = clamp(Math.round(x), -127, 127) & 255; }, s = clamp(Math.round(q.s * 20), 0, 65535); b[at] = q.i & 255; b[at + 1] = q.i >> 8; b[at + 2] = q.k; b[at + 3] = q.u & 255; b[at + 4] = q.u >> 8; b[at + 5] = q.f; b[at + 6] = q.e & 15 | (q.ln & 3) << 4 | (q.arc ? 64 : 0) | (q.back ? 128 : 0); b[at + 7] = q.l & 255; b[at + 8] = q.l >> 8 | (q.toot ? 128 : 0);
  b[at + 9] = q.w; b[at + 10] = s & 255; b[at + 11] = s >> 8; i1(12, q.d * 10); i1(13, q.D * 10); b[at + 14] = clamp(Math.round(q.v * 8), 0, 255); i1(15, q.a * 12); i1(16, q.y * 40); b[at + 17] = clamp(Math.round(q.c * 8), 0, 255); return b;
}
export function unpackCar(b, at) {
  const i1 = i => b[at + i] > 127 ? b[at + i] - 256 : b[at + i], m = b[at + 6]; return { i: b[at] | b[at + 1] << 8, k: b[at + 2], u: b[at + 3] | b[at + 4] << 8, f: b[at + 5], e: m & 15, ln: m >> 4 & 3, arc: m & 64 ? 1 : 0, back: m & 128 ? 1 : 0, l: b[at + 7] | (b[at + 8] & 127) << 8, toot: b[at + 8] & 128 ? 1 : 0, w: b[at + 9], s: (b[at + 10] | b[at + 11] << 8) / 20, d: i1(12) / 10, D: i1(13) / 10, v: b[at + 14] / 8, a: i1(15) / 12, y: i1(16) / 40, c: b[at + 17] / 8 };
}
// what one rider can call out to another without typing. s: the voice in assets/suara, there is an a and a b of each
export const SAPA = [
  { t: 'Duluan, Bang!', s: 'h1' }, { t: 'Makasih, Bang!', s: 'h2' }, { t: 'Hati-hati di jalan!', s: 'h3' }, { t: 'Awas, di depan macet!', s: 'h4' }, { t: 'Order lagi gacor nih!', s: 'h5' }, { t: 'Ngopi dulu, yuk!', s: 'h6' }, { t: 'Maaf, Bang!', s: 'h7' }, { t: 'Balapan, yuk!', s: 'h8' },
];
