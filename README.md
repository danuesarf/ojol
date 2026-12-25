# Ojol BSD

Simulator ojek online di BSD City, Gading Serpong, dan Alam Sutera, skala 1:1, langsung di browser: https://ojol.danusarf.com

Three.js, tanpa framework. Kode game ada di `site/` dan jalan apa adanya, tanpa kompilasi. Pemain lain lewat server kecil di `server/` (Cloudflare Worker dan Durable Objects).

## Jalanin di laptop

```
npm start
```

Buka alamat yang muncul di terminal. HP yang satu Wi-Fi juga bisa, alamatnya ikut ditampilkan. Butuh Node 20 ke atas.

Itu tanpa server: kamu main sendiri bareng 29 ojol buatan. Kalau mau coba yang ramai-ramai:

```
npm install
npm run online
```

Buka http://localhost:8787 di dua jendela.

## Rilis

Push ke `main`, lalu Cloudflare Workers Builds membangun dan menaikkannya ke https://ojol.danusarf.com. Biasanya beres dalam semenit dua menit.

1. `npm run build` memeriksa kode, lalu menyusun `site/` dan `web/` jadi `dist/`. Kalau ada yang salah tulis, build berhenti dan versi yang sedang tayang tetap tayang.
2. `npx wrangler deploy` mengirim `dist/` ke Worker `fragrant-band-7729` (lihat `wrangler.jsonc`).

Semua berkas selain halaman depan masuk ke `b/<versi>/`, jadi browser boleh menyimpannya selamanya dan versi lama tidak pernah tercampur dengan yang baru.

Mau lihat hasil build di laptop dulu: `npm install`, lalu `npm run preview`.

## Main bareng

- Satu kota muat 64 orang (`server/kota.js`). Kalau penuh, kota berikutnya dibuka, paling banyak 8.
- Jam, cuaca, kejadian di kota, dan order dihitung dari jam dinding (`site/js/clock.js`), jadi sama di semua HP tanpa perlu dikirim. Server cuma memutuskan siapa yang duluan ambil order.
- HP cuma mengirim posisi kalau gerakannya beda dari tebakan orang lain (`site/js/wire.js`), kira-kira sekali sedetik. Kota yang isinya satu orang tidur.
- Mobil dan motor di jalan juga sama di semua HP. Tiap kendaraan disetir HP pemain yang paling dekat, yang lain cuma dikabari, dan setirnya pindah tangan sendiri (`site/js/bareng.js`). Ini jalan kalau jarak antarpemain di bawah 640 m, kira-kira tiga pesan sedetik.
- Orang jalan kaki, penyeberang, yang nunggu di halte, galian, dan pedagang juga ikut jam dinding, jadi semua orang ketemu yang sama.
- Lampu merah ikut jam dinding (`site/js/signals.js`). Pemain yang mendekat boleh minta hijau, dan permintaannya disampaikan server ke semua orang.
- Kalau pemain kurang dari 30, sisanya diisi ojol buatan (`site/js/mates.js`).
- Papan ojol dan plang tempat kredit berakhir ada di `server/papan.js`. Pemain asli dan keadaan server bisa dilihat di https://ojol.danusarf.com/kota.html. Yang disimpan cuma nama panggilan, hasil kredit, dan sidik acak dari nomor yang dibuat HP sendiri. Alamat IP tidak disimpan.
- Server mati atau kuota habis: game tetap jalan, cuma tanpa orang lain.

## Isi

| Tempat | Isinya |
| --- | --- |
| `site/js/` | Kode game. Mulai dari `main.js`, lalu `game.js` |
| `server/` | Server main bareng |
| `site/assets/` | Tekstur, model, dan peta BSD |
| `site/vendor/` | three.js 0.186.1 yang sudah dipaketkan. Bikin ulang: `npm i --no-save three@0.186.1`, lalu `npm run vendor`. `langkah.js`: Stride, dipotong seperlunya buat orang yang jalan kaki |
| `web/` | Ikon dan gambar pratinjau tautan |
| `build.mjs`, `serve.mjs` | Penyusun `dist/` dan server kecil buat di laptop |

## Kredit

- Data jalan, bangunan, dan lahan: © kontributor OpenStreetMap, lisensi ODbL
- three.js, lisensi MIT
- Gerak jalan dan lari orangnya pakai Stride (https://patch.gg/jakey/stride), lisensi MIT
- Gerak guling dan berantem: rekaman dari CMU Graphics Lab Motion Capture Database (http://mocap.cs.cmu.edu), dibuat dengan dana NSF EIA-0196217, bebas dipakai, dikerjakan ulang buat game ini
- Gerak menghindar dan sebagian pukulan: pustaka animasi Mesh2Motion (https://github.com/scottpetrovic/mesh2motion-app), asetnya CC0
- Badan orang di jalan: mesin tubuh Humanoit (https://github.com/azakhary/humanoit), lisensi MIT, dan Momentum Human Rig (MHR) dari Meta, lisensi Apache 2.0, sudah diubah buat game ini. Lihat `lisensi/`
- Cara menjahit baju dan memanggang lipatannya dipelajari dari panduan Blueprint Bin (https://blueprintbin.com), lisensi CC BY 4.0. Kodenya ditulis sendiri
- Huruf Overpass, lisensi SIL OFL 1.1
- Teriakan orang di jalan dan omongan matel dibuat komputer: suara Supertonic 3 dari Supertone, lisensi OpenRAIL-M, dijalankan lewat sherpa-onnx
