// Fetches every picture and mesh the ride needs, reporting progress as bytes arrive.
import { T, U, tex, texArray, half } from './gfx.js';
import { DEV } from './device.js';
import { bank } from './mobil.js';

const DIR = new URL('../assets/', import.meta.url).href;
// file: rough size in KB, so the bar moves honestly even when the server sends no length
const FILES = { 'asphalt.jpg': 367, 'asphalt_n.jpg': 489, 'dirt.jpg': 285, 'dirt_n.jpg': 322, 'grass.jpg': 381, 'macro.jpg': 323, 'clouds.jpg': 986, 'awanA.webp': 159, 'awanB.webp': 23, 'detail.jpg': 597, 'detail_n.jpg': 684, 'dial.webp': 54, 'dials.webp': 77, 'decals.webp': 1061, 'signs.webp': 529, 'foliage.webp': 1516, 'foliage_n.webp': 557, 'decals.json': 5, 'signs.json': 2, 'bikes.json': 108, 'motor.json': 1871, 'cockpit.json': 517, 'ao.json': 226, 'muka.json': 508, 'people.json': 295, 'bsd.json': 251, 'huruf.json': 90, 'bsdland.webp': 392, 'utara.json': 540, 'utaraland.webp': 798 };

async function blob(name, tick) {
  const r = await fetch(DIR + name); if (!r.ok) throw new Error(name + ' ' + r.status); const parts = []; let n = 0; const rd = r.body?.getReader?.(); if (!rd) { const b = await r.blob(); tick(name, 1); return b; }
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; tick(name, Math.min(1, n / 1024 / FILES[name])); } tick(name, 1); return new Blob(parts, { type: r.headers.get('content-type') || '' });
}
const image = async b => { const u = URL.createObjectURL(b), i = new Image(); i.src = u; try { await i.decode(); } catch { await new Promise((ok, no) => { if (i.complete && i.naturalWidth) ok(); else { i.onload = ok; i.onerror = () => no(new Error('gambar')); } }); } return i; };

export async function loadAssets(onProgress) {
  const p = {}, total = Object.values(FILES).reduce((a, b) => a + b, 0), tick = (n, f) => { p[n] = f; let s = 0; for (const k in p) s += p[k] * FILES[k]; onProgress?.(s / total); }, out = {};
  await Promise.all(Object.keys(FILES).map(async n => { if (n === 'ao.json') { try { out[n] = JSON.parse(await (await blob(n, tick)).text()); } catch { out[n] = null; tick(n, 1); } return; } const b = await blob(n, tick); out[n] = n.endsWith('json') ? JSON.parse(await b.text()) : await image(b); }));
  return out;
}

// the bikes to come are fetched when they are nearly due. Whoever has no line then rides on with the picture of the old one
const rigs = {}; export const rig = id => rigs[id] ??= fetch(DIR + `rig_${id}.json`).then(r => { if (!r.ok) throw new Error('rig ' + r.status); return r.json(); }).catch(e => { delete rigs[id]; throw e; });

// raw files -> textures. Yields between uploads so the loading screen keeps moving
export async function prepare(raw, step = async () => {}) {
  const a = { ao: raw['ao.json'] }, S = { srgb: true }, C = { srgb: true, clamp: true };
  U.tDet.value = texArray(raw['detail.jpg']); await step(); U.tDetN.value = texArray(raw['detail_n.jpg']); await step(); U.tMacro.value = U.tNoi.value = tex(raw['macro.jpg']);
  a.ground = { asphalt: tex(raw['asphalt.jpg'], S), asphaltN: tex(raw['asphalt_n.jpg']), dirt: tex(raw['dirt.jpg'], S), dirtN: tex(raw['dirt_n.jpg']), grass: tex(raw['grass.jpg'], S) }; a.clouds = tex(raw['clouds.jpg']); a.awan = [tex(await half(raw['awanA.webp']), { clamp: true }), tex(await half(raw['awanB.webp']), { clamp: true })]; a.dial = tex(raw['dial.webp'], C); a.dials = tex(raw['dials.webp'], C);
  const V = l => l.map(r => new T.Vector4(...r)); a.decals = tex(await half(raw['decals.webp']), C); await step(); a.decalRects = V(raw['decals.json'].list); a.decalSets = raw['decals.json'].sets; a.signs = tex(await half(raw['signs.webp']), C); await step(); a.signRects = V(raw['signs.json'].list); a.signSets = raw['signs.json'].sets;
  a.foliage = tex(await half(raw['foliage.webp']), { clamp: true, aniso: 4 }); await step(); a.foliageN = raw['foliage_n.webp'] ? tex(raw['foliage_n.webp'], { clamp: true }) : null; await step(); a.bikes = raw['bikes.json']; a.motor = raw['motor.json']; a.bsd = raw['bsd.json']; a.utara = raw['utara.json']; a.landU = raw['utaraland.webp']; a.huruf = raw['huruf.json']; a.people = raw['people.json']; a.people.muka = raw['muka.json']; a.land = raw['bsdland.webp']; a.cockpit = raw['cockpit.json']; a.mobil = await bank(a.decalRects, step); return a;
}
