// Menyusun dist/ dari site/ dan web/.
// Semua berkas selain halaman depan masuk ke b/<versi>/, jadi browser boleh menyimpannya selamanya dan versi lama tidak pernah tercampur dengan yang baru.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url)), SITE = join(root, 'site'), WEB = join(root, 'web'), DIST = join(root, 'dist');
const host = process.env.SITE_HOST || 'ojol.danusarf.com', commit = /^[0-9a-f]{7}/.exec(process.env.WORKERS_CI_COMMIT_SHA || '')?.[0] || '';
const walk = async d => (await Promise.all((await readdir(d, { withFileTypes: true })).map(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])))).flat();
const once = (text, from, to) => { if (text.split(from).length !== 2) throw new Error(`Seharusnya ada tepat satu: ${String(from).slice(0, 80)}`); return text.replace(from, () => to); };

// Kode yang rusak berhenti di sini, dan yang sedang tayang tetap tayang: salah tulis, impor yang tidak ada, nama yang tidak diekspor
await build({ entryPoints: [join(SITE, 'js/main.js')], bundle: true, write: false, format: 'esm', logLevel: 'error' });
await build({ entryPoints: [join(root, 'server/index.js')], bundle: true, write: false, format: 'esm', logLevel: 'error', external: ['cloudflare:workers'] });

const files = (await walk(SITE)).map(f => relative(SITE, f).split(sep).join('/')).filter(f => f !== 'index.html').sort();
let html = await readFile(join(SITE, 'index.html'), 'utf8');
const hash = createHash('sha256').update(html); for (const f of files) hash.update(f).update(await readFile(join(SITE, f)));
const version = hash.digest('hex').slice(0, 10), base = join(DIST, 'b', version);

await rm(DIST, { recursive: true, force: true });
for (const f of files) { await mkdir(dirname(join(base, f)), { recursive: true }); await cp(join(SITE, f), join(base, f)); }

// Nomor versi ikut masuk ke catatan yang bisa disalin pemain
const device = join(base, 'js/device.js'); await writeFile(device, (await readFile(device, 'utf8')).replace(/BUILD = '[^']*'/, `BUILD = '${version}${commit ? ` ${commit}` : ''}'`));

// Skrip awal tetap di dalam halaman: dia yang menolong kalau berkas lain gagal datang, misalnya pas versi baru lagi dipasang. Aturan keamanan mengizinkan cuma skrip yang sidiknya cocok
const early = /<script>([\s\S]*?)<\/script>/.exec(html), first = `window.FILES=${JSON.stringify(files.filter(f => /\.(js|css)$/.test(f)).map(f => `./b/${version}/${f}`))};${early[1]}`; html = once(html, early[0], `<script>${first}</script>`);
const mark = createHash('sha256').update(first).digest('base64');

const about = 'Simulator ojek online di BSD City skala 1:1. Ambil order, jemput, antar, jangan sampai nabrak. Langsung main di HP atau laptop.';
const search = /<meta name="claude:search"[^>]*>\n/.exec(html); html = once(html, search[0], `<meta name="description" content="${about}">
<meta name="ojol-online" content="1">
<link rel="canonical" href="https://${host}/">
<meta property="og:type" content="website"><meta property="og:locale" content="id_ID"><meta property="og:site_name" content="Ojol BSD">
<meta property="og:title" content="Ojol BSD"><meta property="og:description" content="${about}">
<meta property="og:url" content="https://${host}/"><meta property="og:image" content="https://${host}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Naik motor di jalan BSD, ada truk dan motor lain di depan">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="./icon.svg" type="image/svg+xml"><link rel="icon" href="./icon-48.png" sizes="48x48"><link rel="apple-touch-icon" href="./icon-180.png">
<link rel="manifest" href="./app.webmanifest"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Ojol BSD"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
`);
for (const a of ['./style.css', './vendor/three.min.js', './js/main.js']) html = once(html, a, `./b/${version}/${a.slice(2)}`);
await writeFile(join(DIST, 'index.html'), html);
await cp(WEB, DIST, { recursive: true });

await writeFile(join(DIST, 'app.webmanifest'), JSON.stringify({
  name: 'Ojol BSD', short_name: 'Ojol BSD', lang: 'id', description: about, id: '/', start_url: '/', scope: '/',
  display: 'fullscreen', display_override: ['fullscreen', 'standalone'], background_color: '#20262a', theme_color: '#0a6b43', categories: ['games'],
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n');
await writeFile(join(DIST, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-${mark}' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self' wss://${host} https://cloudflareinsights.com; manifest-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'
/b/*
  Cache-Control: public, max-age=31536000, immutable
`);

const out = await walk(DIST); let size = 0; for (const f of out) size += (await stat(f)).size;
console.log(`Versi ${version}${commit ? ` (${commit})` : ''}: ${out.length} berkas, ${(size / 1048576).toFixed(1)} MB di dist/`);
