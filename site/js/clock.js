// One city for everybody. The hour, the weather, what is going on in town and which orders hang in the air all follow from the clock on the wall,
// so every phone arrives at the same BSD without anybody having to send it. The server uses this very file.
export const DAY = 2500, LIGHT = .76, HOLD = 36, OPEN = 31, CROWD = 42, FULL = 64; // seconds a day lasts here, the share of it that is daylight / how often a place may come up with an order, and how long it stays open / riders a room always has, and the most it takes
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// the same throw of the dice everywhere, for up to three whole numbers. 0 up to 1
export function dice(a, b = 0, c = 0) { let h = Math.imul(a ^ 0x5bd1e995, 0x9E3779B1) ^ Math.imul(b + 0x7f4a7c15 | 0, 0x85EBCA77) ^ Math.imul(c + 0x2545F491 | 0, 0xC2B2AE3D); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296; }
// seconds since 1970, corrected by what the server says when there is one
export const clock = { off: 0, now() { return Date.now() / 1000 + this.off; } };
export const hourAt = t => { const u = t % DAY / DAY; return u < LIGHT ? 5.2 + 14 * u / LIGHT : (19.2 + 10 * (u - LIGHT) / (1 - LIGHT)) % 24; };

// showers: mostly in the afternoon, three and a half minutes each, sometimes two in a row
const WET = 210, shower = k => { const h = hourAt((k + .5) * WET); return dice(k, 11) < (h > 13 && h < 19.5 ? .34 : .13) ? .6 + .4 * dice(k, 12) : 0; };
export function rainAt(t) { const k = Math.floor(t / WET), u = t - k * WET, a = shower(k), e = 13; return u < WET / 2 ? shower(k - 1) + (a - shower(k - 1)) * sm(-e, e, u) : a + (shower(k + 1) - a) * sm(-e, e, u - WET); }

// something is always about to happen somewhere. who: which places, mul: what their orders pay
const SPAN = 300, HAPPEN = [
  { k: 'makan', n: 'Jam lapar', d: 'Semua order makanan ongkosnya naik 60%', type: 'makanan', mul: 1.6 },
  { k: 'konser', n: 'Konser bubar di ICE', d: 'Penumpang dari ICE dan sekitarnya bayar dua kali lipat', near: 'ICE BSD', r: 700, type: 'orang', mul: 2 },
  { k: 'aeon', n: 'Diskon gede di AEON', d: 'Order dari AEON dan sekitarnya naik 80%', near: 'AEON Mall', r: 650, mul: 1.8 },
  { k: 'kampus', n: 'Ujian selesai', d: 'Anak kampus minta diantar, ongkosnya naik 80%', kind: 'kampus', r: 0, mul: 1.8 },
  { k: 'paket', n: 'Harbolnas', d: 'Semua kiriman barang ongkosnya naik 70%', type: 'paket', mul: 1.7 },
  { k: 'berkah', n: 'Jumat berkah', d: 'Tip semua orang dua kali lipat', tip: 2 },
  { k: 'ramai', n: 'Order lagi gacor', d: 'Order lebih banyak di mana-mana', more: 1.8 },
  { k: 'sms', n: 'Midnight sale Summarecon', d: 'Order dari Summarecon Mall dan sekitarnya bayar dua kali lipat', near: 'Summarecon Mall Serpong', r: 750, mul: 2 },
  { k: 'sutera', n: 'Alam Sutera lagi ramai', d: 'Order dari Living World dan sekitarnya naik 90%', near: 'Living World', r: 900, mul: 1.9 },
];
export function eventAt(t) { const k = Math.floor(t / SPAN), u = t - k * SPAN; if (dice(k, 21) > .72 || u < 25 || u > 265) return null; const e = HAPPEN[Math.floor(dice(k, 22) * HAPPEN.length)]; return { ...e, id: k, left: 265 - u, t: u - 25 }; }

// ---- orders. Every place has its own beat; whether something comes of it, and what, is in the dice. id: the beat and the place in one number
export const orderId = (p, k) => k * 512 + p, orderOf = id => ({ p: id % 512, k: Math.floor(id / 512) });
const beat = p => dice(p, 31) * HOLD;
export const slotAt = (p, t) => Math.floor((t + beat(p)) / HOLD), slotStart = (p, k) => k * HOLD - beat(p);
export const comes = (p, k, want) => dice(k, p, 41) < want; // want: how busy a place is, 0..1
// one of the room's own riders may be quicker. Gives back who and when, in seconds after it came up, or nothing. Riders with a number below `bots` are about
export function snatch(p, k, bots) { if (dice(k, p, 51) > .34) return null; const who = Math.floor(dice(k, p, 52) * CROWD); return who < bots ? { who, at: 8 + dice(k, p, 53) * 20 } : null; }
