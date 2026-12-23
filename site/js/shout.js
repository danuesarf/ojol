// What the street shouts at him, and in whose voice. Some three dozen short lines in one little file, fetched when the ride has begun.
const WHY = { diam: 'd', mundur: 'm', lawan: 'l', merah: 'r', senggol: 's', pelan: 'p' }, PEER = ['d8', 'd6', 'm5', 'l2', 'r4', 's2'];
const at = n => new URL('../assets/' + n, import.meta.url).href;
export class Shouts {
  constructor(sound) { this.s = sound; this.last = []; this.t = 0; }
  async load() { if (this.j || this.busy) return; this.busy = 1; try { const [j, m] = await Promise.all([fetch(at('suara.json')).then(r => r.json()), fetch(at('suara.mp3')).then(r => r.arrayBuffer())]); this.j = j; const c = this.s.ctx; if (c) this.s.vo = { cut: j.cut, buf: await new Promise((ok, no) => { const p = c.decodeAudioData(m, ok, no); p?.catch?.(no); }) }; } catch { } this.busy = 0; }
  // v: the vehicle, why: what he did. Gives back the words and who said them, or nothing
  give(v, why) {
    const j = this.j; if (!j) return null; const moto = v.c === 'moto', ojol = moto && /^ojol/.test(v.who || ''), she = moto ? /ibu/.test(v.who || '') : v.c === 'car' && !/angkot|pick|pikap|elf/.test(v.kind) && !v.D?.[2] && v.seed < .34, p = WHY[why] || 'd'; let l = Object.keys(j.say).filter(k => k[0] === p && j.she.includes(k) === she); if (ojol) l = l.filter(k => PEER.includes(k)).concat(l.filter(k => !PEER.includes(k) && Math.random() < .3)); if (!moto || p !== 's') { } else l = l.filter(k => k !== 's1'); if (!l.length) l = Object.keys(j.say).filter(k => k[0] === p); const f = l.filter(k => !this.last.includes(k)); if (f.length) l = f; const id = l[Math.floor(Math.random() * l.length)]; this.last.push(id); if (this.last.length > 7) this.last.shift();
    const who = v.c === 'truck' ? 'Sopir truk' : v.c === 'bus' ? 'Sopir bus' : v.kind === 'angkot' ? 'Sopir angkot' : /pick|pikap/.test(v.kind) ? 'Sopir pikap' : v.kind === 'elf' ? 'Sopir elf' : moto ? ojol ? 'Sesama ojol' : she ? 'Ibu naik matic' : /bapak|keluarga/.test(v.who || '') ? 'Bapak naik motor' : 'Mas naik motor' : v.D?.[2] === 1 ? 'Sopir taksi' : she ? 'Ibu di mobil' : 'Bapak di mobil'; this.s.shout(v, id); return { id, who, t: j.say[id] };
  }
}
