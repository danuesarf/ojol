// Who is really about, for whoever runs the game: the real players' board, and whether two phones can see each other through the server.
const $ = id => document.getElementById(id), rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID'), hex = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const rows = (id, L, none) => { const T = $(id); T.replaceChildren(); if (!L.length) { const td = document.createElement('td'); td.textContent = none; td.style.width = 'auto'; const tr = document.createElement('tr'); tr.append(td); T.append(tr); return; } for (const r of L) { const tr = document.createElement('tr'); r.forEach((t, i) => { const td = document.createElement('td'); td.textContent = t; if (i > 1) td.className = 'a'; tr.append(td); }); T.append(tr); } };
const ago = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'barusan' : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`; };
async function board() {
  try {
    const d = await (await fetch('/papan')).json(); $('n').textContent = d.orang; const best = L => L.slice(0, 10).map((q, i) => [i + 1, q[1], `${q[2]} cicilan`, rp(q[3])]); rows('h', best(d.hari), 'Belum ada yang bayar cicilan hari ini.'); rows('a', best(d.semua), 'Masih kosong.');
    rows('g', d.nisan.slice(0, 10).map((q, i) => [i + 1, q[0], q[3] === 'rs' ? 'masuk RS' : 'ditarik leasing', `cicilan ke-${q[1] + 1}`, ago(q[6])]), 'Belum ada.'); rows('m', (d.harian || []).map(q => ['', new Date((q[0] + .5) * 864e5).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' }), `${q[2]} kali masuk`, `paling ramai ${q[1]}`]), 'Belum ada catatan.');
  } catch { $('n').textContent = '?'; $('k').textContent = 'papannya nggak bisa dibuka'; }
}
// two riders far outside town, who are gone again in a second
const join = n => new Promise((ok, no) => { const w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?tes`), c = { w, pos: 0, r: 1e9 }, t = setTimeout(() => no(new Error('nggak ada jawaban')), 8000); w.binaryType = 'arraybuffer'; w.onopen = () => w.send(JSON.stringify({ k: 'halo', v: 1, tok: hex(), n, j: 'baru', b: 'bebek', c: 0, o: 0 })); w.onmessage = e => { if (typeof e.data !== 'string') { c.pos++; return; } const m = JSON.parse(e.data); if (m.k === 'halo') { clearTimeout(t); c.hi = m; ok(c); } if (m.k === 'jam') c.r = Math.min(c.r, performance.now() - m.c); }; w.onerror = () => no(new Error('ditolak')); w.onclose = e => no(new Error(`ditutup, ${e.code} ${e.reason}`)); });
async function line() {
  const s = $('s'), wait = ms => new Promise(f => setTimeout(f, ms)); let a, b; try {
    a = await join('Tes satu'); for (let i = 0; i < 4; i++) { a.w.send(JSON.stringify({ k: 'jam', c: performance.now() })); await wait(180); } b = await join('Tes dua'); await wait(120); const p = new Uint8Array(18); p[0] = 1; const x = (11900 + 80000) * 100; for (const o of [3, 6]) { p[o] = x & 255; p[o + 1] = x >> 8 & 255; p[o + 2] = x >> 16; } a.w.send(p); for (let i = 0; i < 20 && !b.pos; i++) await wait(100);
    s.className = b.pos ? 'ok' : 'no'; s.textContent = b.pos ? 'Server jalan, dua HP bisa saling lihat' : 'Server menjawab, tapi posisi nggak sampai'; $('d').textContent = `Pulang pergi ${Math.round(a.r)} milidetik`;
  } catch (e) { s.className = 'no'; s.textContent = 'Server main bareng nggak bisa dihubungi. Game tetap jalan sendiri-sendiri.'; $('d').textContent = String(e.message || e); } a?.w.close(); b?.w.close();
}
board().then(line); setInterval(board, 30000);
