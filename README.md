# Ojol BSD

Simulator ojek online di BSD City, skala 1:1, langsung di browser: https://ojol.danusarf.com

Three.js, tanpa framework. Kode game ada di `site/` dan jalan apa adanya, tanpa kompilasi.

## Jalanin di laptop

```
npm start
```

Buka alamat yang muncul di terminal. HP yang satu Wi-Fi juga bisa, alamatnya ikut ditampilkan. Butuh Node 20 ke atas.

## Rilis

Push ke `main`, lalu Cloudflare Workers Builds membangun dan menaikkannya ke https://ojol.danusarf.com. Biasanya beres dalam semenit dua menit.

1. `npm run build` memeriksa kode, lalu menyusun `site/` dan `web/` jadi `dist/`. Kalau ada yang salah tulis, build berhenti dan versi yang sedang tayang tetap tayang.
2. `npx wrangler deploy` mengirim `dist/` ke Worker `fragrant-band-7729` (lihat `wrangler.jsonc`).

Semua berkas selain halaman depan masuk ke `b/<versi>/`, jadi browser boleh menyimpannya selamanya dan versi lama tidak pernah tercampur dengan yang baru.

Mau lihat hasil build di laptop dulu: `npm install`, lalu `npm run preview`.

## Isi

| Tempat | Isinya |
| --- | --- |
| `site/js/` | Kode game. Mulai dari `main.js`, lalu `game.js` |
| `site/assets/` | Tekstur, model, dan peta BSD |
| `site/vendor/` | three.js 0.186.1 yang sudah dipaketkan. Bikin ulang: `npm i --no-save three@0.186.1`, lalu `npm run vendor` |
| `web/` | Ikon dan gambar pratinjau tautan |
| `build.mjs`, `serve.mjs` | Penyusun `dist/` dan server kecil buat di laptop |

## Kredit

- Data jalan, bangunan, dan lahan: © kontributor OpenStreetMap, lisensi ODbL
- three.js, lisensi MIT
- Huruf Overpass, lisensi SIL OFL 1.1
- Teriakan orang di jalan dibuat komputer: suara Supertonic 3 dari Supertone, lisensi OpenRAIL-M, dijalankan lewat sherpa-onnx
