// Force Majeure - the narrator: one recorded line for each disaster, fetched a chapter at a time when it is needed.
// Produced by Jack Orville Rose Jr.
const books = new Map(), said = new Map(); let index = null;
export async function line(d) {
  if (said.has(d.n)) return said.get(d.n); index ||= fetch('./voice/index.json').then(r => { if (!r.ok) throw new Error('voice'); return r.json(); }).catch(e => { index = null; throw e; }); const at = (await index)[d.n]; if (!at) return null;
  if (!books.has(d.cat)) books.set(d.cat, fetch(`./voice/${d.cat}.mp3`).then(r => { if (!r.ok) throw new Error('voice'); return r.arrayBuffer(); }).catch(e => { books.delete(d.cat); throw e; })); const file = await books.get(d.cat), C = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!C) return null;
  const buf = await new C(1, 1, 48000).decodeAudioData(file.slice(at[0], at[0] + at[1])); said.set(d.n, buf); if (said.size > 6) said.delete(said.keys().next().value); return buf;
}
