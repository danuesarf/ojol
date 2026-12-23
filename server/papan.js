// The board everybody shares: the best loans of today and of all time, and the last places where somebody's ride came to an end.
import { DurableObject } from 'cloudflare:workers';
import { dueOf } from '../site/js/run.js';

const hariKe = ms => Math.floor(ms / 86400000 + 7 / 24), LIST = 30, GRAVES = 60, STEP = 45000; // days counted in Jakarta time / ms an instalment takes at the very least, on average

export class Papan extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS jalan (r TEXT PRIMARY KEY, tok TEXT, n TEXT, b TEXT, c INTEGER, o INTEGER, c0 INTEGER, t0 INTEGER, t INTEGER, hari INTEGER, w TEXT);
      CREATE INDEX IF NOT EXISTS jalan_hari ON jalan (hari, c DESC, o DESC); CREATE INDEX IF NOT EXISTS jalan_c ON jalan (c DESC, o DESC);
      CREATE TABLE IF NOT EXISTS nisan (id INTEGER PRIMARY KEY AUTOINCREMENT, n TEXT, c INTEGER, b TEXT, w TEXT, x REAL, z REAL, t INTEGER);
      CREATE TABLE IF NOT EXISTS harian (hari INTEGER PRIMARY KEY, puncak INTEGER, masuk INTEGER);
      CREATE TABLE IF NOT EXISTS kota (nama TEXT PRIMARY KEY, n INTEGER, t INTEGER)`);
  }

  // one more instalment, or the end of a loan. Believed only as far as the clock allows
  catat(e) {
    const now = Date.now(), hari = hariKe(now), old = this.sql.exec('SELECT * FROM jalan WHERE r = ?', e.r).toArray()[0]; if (old && old.tok !== e.tok) return { ok: false };
    if (old?.w) return { ok: false }; const c0 = old ? old.c0 : e.c, t0 = old ? old.t0 : now; if (c0 > 3 || e.c > c0 + 1 + (now - t0) / STEP || old && e.c < old.c) return { ok: false };
    let most = 5e5; for (let i = 0; i < e.c + 1; i++) most += dueOf(i) * 3; const o = Math.min(e.o, most);
    this.sql.exec('INSERT INTO jalan (r, tok, n, b, c, o, c0, t0, t, hari, w) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (r) DO UPDATE SET n = excluded.n, b = excluded.b, c = excluded.c, o = excluded.o, t = excluded.t, hari = excluded.hari, w = excluded.w', e.r, e.tok, e.n, e.b, e.c, o, c0, t0, now, hari, e.w);
    if (e.w && Number.isFinite(e.x) && e.c > 0) { this.sql.exec('INSERT INTO nisan (n, c, b, w, x, z, t) VALUES (?, ?, ?, ?, ?, ?, ?)', e.n, e.c, e.b, e.w, e.x, e.z, now); this.sql.exec('DELETE FROM nisan WHERE id <= (SELECT MAX(id) FROM nisan) - ?', GRAVES); }
    if (e.w && now - (this.swept || 0) > 3600000) { this.swept = now; this.sql.exec('DELETE FROM jalan WHERE hari < ? AND r NOT IN (SELECT r FROM jalan ORDER BY c DESC, o DESC LIMIT 200)', hari - 1); this.sql.exec('DELETE FROM harian WHERE hari < ?', hari - 60); }
    return { ok: true };
  }

  // everybody's best, one line each. The first letters of who he is let a phone find its own line
  best(where, ...v) { return this.sql.exec(`SELECT tok, n, b, c, o FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY tok ORDER BY c DESC, o DESC) AS k FROM jalan WHERE c > 0 ${where}) WHERE k = 1 ORDER BY c DESC, o DESC LIMIT ${LIST}`, ...v).toArray().map(q => [q.tok.slice(0, 8), q.n, q.c, q.o, q.b]); }
  daftar() { const now = Date.now(); return { t: now, orang: this.people(), harian: this.sql.exec('SELECT hari, puncak, masuk FROM harian ORDER BY hari DESC LIMIT 7').toArray().map(q => [q.hari, q.puncak, q.masuk]), hari: this.best('AND hari = ?', hariKe(now)), semua: this.best(''), nisan: this.sql.exec('SELECT n, c, b, w, x, z, t FROM nisan ORDER BY id DESC').toArray().map(q => [q.n, q.c, q.b, q.w, Math.round(q.x), Math.round(q.z), q.t]) }; }

  // how many are about, town by town, and the busiest moment of the day
  people() { return this.sql.exec('SELECT SUM(n) AS n FROM kota WHERE t > ?', Date.now() - 6 * 3600000).one().n || 0; }
  hitung(room, n, more) { const now = Date.now(); this.sql.exec('INSERT INTO kota (nama, n, t) VALUES (?, ?, ?) ON CONFLICT (nama) DO UPDATE SET n = excluded.n, t = excluded.t', room, n, now); const all = this.people(); if (more) this.sql.exec('INSERT INTO harian (hari, puncak, masuk) VALUES (?, ?, 1) ON CONFLICT (hari) DO UPDATE SET puncak = MAX(puncak, excluded.puncak), masuk = masuk + 1', hariKe(now), all); return all; }
}
