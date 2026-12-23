// A name on a jacket: letters and digits, not too long, nothing that would start a fight. Whoever tries gets a number instead.
const BAD = ['anjing', 'anjrit', 'anying', 'bangsat', 'babi', 'bajingan', 'bencong', 'bego', 'brengsek', 'jancok', 'jancuk', 'cukimai', 'kontol', 'kntl', 'memek', 'mmk', 'ngentot', 'ngentod', 'ngewe', 'entot', 'pantek', 'pepek', 'perek', 'lonte', 'pelacur', 'jablay', 'titit', 'tolol', 'goblok', 'goblog', 'kampret', 'keparat', 'setan', 'iblis', 'pukimak', 'puki', 'toket', 'itil', 'jembut', 'peler', 'colmek', 'coli', 'bokep', 'porno', 'sange', 'perkosa', 'fuck', 'shit', 'bitch', 'cunt', 'dick', 'penis', 'vagina', 'pussy', 'nigg', 'faggot', 'rape', 'hitler', 'nazi', 'isis', 'teroris', 'cina babi', 'kafir', 'slot88', 'gacor88', 'judol'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g' };
const flat = s => s.toLowerCase().normalize('NFKD').replace(/[0-9]/g, c => LEET[c] || c).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
const SHUT = BAD.map(flat);

export function bersih(raw, nr) {
  const n = String(raw ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim(), f = flat(n);
  return !n || SHUT.some(b => f.includes(b)) ? `Abang ${100 + (nr % 900)}` : n;
}
