/* One list of everything that can be folded: the starter models, the 500 origami plans, the 500 airplanes and the techniques. */
(function (root) {
'use strict';
const LEVEL = ['', 'Easy', 'Simple', 'Medium', 'Hard', 'Expert'];
/* "Fold both corners in[9]. Press." -> the instruction, the rest, and the techniques it names */
const words = t => { const refs = [...new Set([...t.matchAll(/\[(\d+)\]/g)].map(m => +m[1]))], s = t.replace(/\s*\[\d+\]/g, '').split(/(?<=[.!?])\s+(?=[A-Z0-9"])/); let say = s.shift(); return { say: say.replace(/\.$/, ''), hint: s.join(' '), refs }; };
/* text to search in: small letters without accents or signs. "Jack-o'-lantern" -> "jack o lantern" */
const plain = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2018\u2019]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/* what people type, and what it is called here */
const ODD = { rex: 'dinosaur', trex: 'dinosaur', dino: 'dinosaur', dinos: 'dinosaur', buses: 'bus', mice: 'mouse', geese: 'goose', people: 'person', children: 'child', plane: 'airplane', planes: 'airplane', aeroplanes: 'airplane' }, TAGS = { planes: 'paper airplane aeroplane', techs: 'folding technique', plans: 'origami', sheets: 'origami', start: 'origami' };
/* small shelves that say the same as a bigger one stand on that one */
const SAME = { 'Food and drink': 'Food', 'Insects and spiders': 'Insects, reptiles and amphibians', 'Cards and pop-ups': 'Pop-up cards', 'Envelopes and pockets': 'Envelopes and folded letters' };
/* the order of the shelves: the ones children like best come first, airplanes are at the very bottom */
const FIRST = ['Fun for kids', 'Start here', 'Fun and cute', 'Animal faces', 'Birds, fish and other creatures', 'Pop-up cards', 'Paper chains and snowflakes', 'People and holidays', 'Homes, vehicles and everyday things', 'Food', 'Hearts and stars', 'Corner bookmarks', 'Clothes', 'Land animals', 'Birds', 'Sea creatures', 'Insects, reptiles and amphibians', 'Flowers and plants', 'Toys, games and action models', 'Faces, people and holidays', 'Stars, hearts and ornaments', 'Boats, vehicles and space', 'Hats, clothes and jewelry', 'Boxes, bowls and containers'], rank = c => { const i = FIRST.indexOf(c); return c.startsWith('Airplanes:') ? 900 : c === 'Folding techniques' ? 800 : i >= 0 ? i : /^Useful/.test(c) ? 300 : 200; };
/* toys, pets and other things children ask for first: all our own designs (numbers above 2000) and these */
const KIDS = new Set([2, 7, 8, 15, 35, 90, 132, 250, 251, 261, 262, 263, 264, 270, 277, 278, 350, 408, 409, 411, 415, 417, 419, 420, 422, 423, 425, 426, 427, 428, 439, 473, 474, 476, 479, 480, 481, 1432, 1435, 1437, 1443, 1445, 1446, 1448, 1451, 1487, 1488, 1491, 1497, 1500, 1896, 1980, 1989]);
/* the top shelf */
const BEST = [2110, 2146, 2113, 2102, 2105, 2100, 2151, 2116, 2133, 2092, 2114, 2093, 2089, 2138, 2099, 2087, 2125, 2120, 2103, 2104, 2136, 2127, 2117, 2147, 2145, 2028, 2037, 2051, 2052, 2038, 2007, 2016];
/* plans that fold the same way as one of the starter models */
const TWIN = new Set([41, 42, 122, 146, 303, 351]);
root.Library = { LEVEL, words, plain, ODD, rank,
  build({ plans, planes, techs, sheets = [] }) {
    const L = { start: root.MODELS.map(m => ({ kind: 'start', cat: 'Start here', ...m })), plans: [], planes: planes.map((p, i) => ({ ...root.planeModel(p), kind: 'planes', cat: p.c, paper: root.FLYPAPER ? root.FLYPAPER[i % root.FLYPAPER.length] : 'letter', fly: p.g.fly, facts: `${p.g.fly === 'Tricks' ? 'A stunt plane' : p.g.fly === 'All-round' ? 'An all-rounder' : p.g.fly === 'Glider' ? 'A glider' : 'A fast flyer'}. Wingspan ${p.g.span}, length ${p.g.len}. It balances ${p.g.cg}.` })), techs: [] };
    L.sheets = root.sheetModel ? sheets.map(p => root.sheetModel(p)) : [];
    if (root.Plans) L.plans = plans.filter(p => root.Plans.F[p.n] && !TWIN.has(p.n)).map(p => root.Plans.model(p)); if (root.Techs) L.techs = techs.filter(t => root.Techs.T[t.n] && !root.Techs.todo.has(t.n)).map(t => root.Techs.model(t));
    for (const m of [...L.plans, ...L.sheets]) m.cat = SAME[m.cat] || m.cat;
    L.kids = L.plans.filter(m => m.plan.n > 2000 || KIDS.has(m.plan.n)); L.best = BEST.map(n => L.plans.find(m => m.plan.n === n)).filter(Boolean);
    /* a hundred models to begin with: the hand-made ones and the easiest of the plans, short ones first */
    const easy = L.plans.filter(m => m.plan.lv === 1).sort((a, b) => a.n - b.n || a.plan.n - b.plan.n); L.start = [...L.start, ...easy.slice(0, 100 - L.start.length)];
    const name = n => techs[n - 1] ? techs[n - 1].name : ''; for (const m of [...L.start, ...L.plans, ...L.sheets, ...L.planes, ...L.techs]) { const p = m.plan; const all = [m.name, m.cat, m.level, m.about, m.fly || '', p ? p.paper || '' : '', m.tags = TAGS[m.kind] || '', ...(p && p.t ? p.t.map(name) : [])].join(' '); /* "pop-up" is found as pop up and as popup */ m.hay = plain(all) + ' ' + (all.match(/\w+(?:-\w+)+/g) || []).map(w => plain(w.replace(/-/g, ''))).join(' '); }
    return L;
  }
};
/* for the tools */
root.allModels = load => { const L = root.Library.build({ plans: load('plans'), planes: load('planes'), techs: load('techniques'), sheets: load('sheets') }); return [...L.start.filter(m => m.kind === 'start'), ...L.plans, ...L.sheets, ...L.planes.filter(m => m.plan.a.n.some(o => o[0] === 'W')), ...L.techs]; };
})(typeof window === 'undefined' ? globalThis : window);
