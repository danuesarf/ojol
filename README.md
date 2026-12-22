# Ojol BSD

Simulator ojek online di BSD City, skala 1:1, langsung di browser: https://ojol.danusarf.com

Three.js, tanpa framework. Semua kode game ada di `site/`, jalan apa adanya tanpa kompilasi.

## Jalanin di laptop

```
npm start
```

Lalu buka alamat yang muncul di terminal. Butuh Node 20 ke atas.

## Rilis

Setiap push ke `main` otomatis dibangun dan naik ke https://ojol.danusarf.com lewat Cloudflare Workers Builds:

1. `npm run build` menyusun `site/` dan `web/` jadi `dist/`. Semua berkas selain halaman depan masuk ke `b/<versi>/`, jadi boleh disimpan browser selamanya dan versi lama tidak pernah tercampur dengan yang baru.
2. `npx wrangler deploy` mengirim `dist/` ke Worker `fragrant-band-7729` (lihat `wrangler.jsonc`).

## Isi

| Folder | Isinya |
| --- | --- |
| `site/js/` | Kode game. Mulai dari `main.js`, lalu `game.js` |
| `site/assets/` | Tekstur, model, dan peta BSD |
| `site/vendor/` | three.js yang sudah dipaketkan |
| `web/` | Ikon dan gambar pratinjau tautan |
| `build.mjs` | Penyusun `dist/` |

## Kredit

Data jalan, bangunan, dan lahan: © kontributor OpenStreetMap, lisensi ODbL.
