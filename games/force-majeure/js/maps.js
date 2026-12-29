// Force Majeure - the six places, what the land is like in each, and which disasters really happen there.
// Produced by Jack Orville Rose Jr.
import { clamp, lerp, smooth, noise2, fbm, ridged, spline, polyDist } from './util.js';

const box = (x, z, cx, cz, hx, hz, r) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
const circ = (x, z, cx, cz, r) => Math.hypot(x - cx, z - cz) - r;
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
const quayAt = (x, z) => smooth(330, 372, z) * smooth(-50, -10, x) * smooth(470, 440, x);

const CREEK = [[-300, -1500], [-250, -900], [-215, -560], [-165, -70], [-150, 0], [-125, 90], [-108, 190], [-126, 300], [-118, 400], [-100, 520], [-150, 900], [-60, 1500]];
const WEST = [[-60, 120], [-122, 120], [-185, 128], [-250, 165], [-330, 170]];

export const MAPS = [
  {
    id: 'island', name: 'Port Halvard', kind: 'Volcanic island', blurb: 'A harbor city under a live volcano, with open ocean on every side.',
    real: 'Eruptions, tsunamis, great quakes, typhoons', sea: true, volcano: true, peak: true, river: true, lake: [-172, -88],
    volc: { x: -230, z: -310, r: 360, rim: 40 }, bed: -4.6, pond: [-172, -88, 34], creek: [[-165, -70], [-150, 0], [-125, 90], [-108, 190], [-126, 300], [-118, 400], [-100, 520]], plain: [5.2, 12.7], quay: 5.2, low: 3.6,
    roads: [[...WEST, [-400, 120], [-430, 30], [-410, -60], [-440, -150], [-400, -215]], [[-250, 165], [-262, 235], [-235, 310], [-170, 345], [-126, 350], [-60, 360]], [[180, -60], [172, -110], [205, -150], [265, -165], [315, -205], [300, -262], [240, -285]], [[-330, 170], [-370, 235], [-345, 310]]],
    shape(x, z, tm) {
      let sd = smin(circ(x, z, -190, -250, 370), circ(x, z, -270, 220, 195), 90); sd = smin(sd, circ(x, z, 250, -205, 245), 90); const bx = box(x, z, 180, 150, 285, 245, 46); sd = Math.min(smin(sd, bx, 50), bx); sd += (fbm(x * .0065 + 3, z * .0065, 5) * 62 + 6) * (1 - tm) * smooth(-30, 40, Math.abs(bx) + 20);
      const V = this.volc, L = -sd, harbour = quayAt(x, z); let y; if (L < 0) y = lerp(-44 * (1 - Math.exp(L / 150)), -7.5 * smooth(0, -5, L) - 36 * (1 - Math.exp(Math.min(0, L + 60) / 170)), harbour); else y = lerp(6 * (1 - Math.exp(-L / 48)), 5.2, harbour);
      const farm = smooth(190, 120, Math.hypot(x + 270, z - 225)), inl = smooth(15, 170, L) * (1 - tm); y += inl * (10 + fbm(x * .006, z * .006, 5) * 34) * (1 - farm * .86);
      const d1 = Math.hypot(x - 255, (z + 225) * 1.15) + fbm(x * .008, z * .008, 4) * 60; y += smooth(255, 10, d1) ** 1.25 * 92 * (.62 + .55 * ridged(x * .0055 + 9, z * .0055, 5)) * (1 - tm);
      const vx = x - V.x, vz = z - V.z, cr = Math.hypot(vx, vz), wr = cr + fbm(x * .009 + 40, z * .009, 5) * 44 * smooth(20, 140, cr), t = 1 - wr / V.r;
      if (t > 0) { const an = Math.atan2(vz, vx), gul = ridged(Math.cos(an) * 3.1 + 5, Math.sin(an) * 3.1 + wr * .0025, 4); let v = 292 * Math.pow(t, 1.85); v += (gul - .55) * 34 * smooth(0, .25, t) * smooth(.9, .55, t); y += v * smooth(-10, 60, L); }
      if (cr < V.rim + 14) y = lerp(y, 236 + fbm(x * .05, z * .05, 3) * 9 - 46 * smooth(V.rim, V.rim * .35, cr), smooth(V.rim + 14, V.rim - 4, cr)); return [y, L, (1 - tm) * smooth(8, 40, L) * smooth(30, 60, cr)];
    },
    farm: (x, z) => smooth(176, 160, Math.hypot(x + 270, z - 225) + noise2(x * .03, z * .03) * 9),
    wood: (x, z, h) => smooth(-.12, .22, fbm(x * .008 + 60, z * .008, 4) + .32) * smooth(3, 7, h) * smooth(205, 130, h),
    rows: ['HHHHHHHH', 'HHMMMMPH', 'HHMTTTMH', 'HHMPTTMH', 'HPMTTTMH', 'HHMMMMMD', 'OOOODDDD'], floors: { tower: [11, 27], big: 46, mid: [3, 8], hotel: [6, 12] },
    farms: [[-300, 200], [-215, 255], [-322, 262], [-205, 185], [-345, 195]], turbines: [[205, -262], [252, -228], [300, -196], [160, -205], [318, -262]], marks: ['lighthouse', 'cranes', 'watertower', 'mast', 'observatory', 'bridge', 'wheel', 'piers', 'ship', 'boats'], mast: [282, -290], observatory: [-398, -222],
    trees: { n: 1, pine: (h, x, z) => clamp((h - 34) / 60 + noise2(x * .01, z * .01) * .6), palm: h => h < 8 ? .5 : 0, s: [.7, 1.25], shore: true, street: 0, quay: 2 }, air: {}, hour: 17.1, title: ['wedge-tornado', 'category-3-hurricane', 'strombolian-eruption', 'meteor-shower', 'lightning-siege'],
    nat: { volcano: /./, wave: /^(?!lake)/i, quake: /./, storm: /tropical|hurricane|typhoon|monsoon|gale|williwaw|thunderstorm/i, flood: /flash|coastal|compound|rising|river|urban|cloudburst|great inland|subglacial|black rain/i, slide: /lahar|volcano|cliff|rock|debris|mud|bluff|submarine|falls down/i, impact: /./, sky: /./, earth: /geyser|steam|lava|uplift|bulging|sulfide|limnic|tide|milky|mud/i, chain: /./, tornado: /waterspout|volcanic|ash devil/i, fire: /lava|forest|crown|hillside/i }
  },
  {
    id: 'plains', name: 'Cutler Flats', kind: 'Great Plains farm town', blurb: 'A grain town in Tornado Alley. Nothing but wheat, sky and one water tower.',
    real: 'Tornadoes, hail, derechos, blizzards, grass fires', river: true, lake: [-172, -88], bed: -2.4, pond: [-172, -88, 34], creek: CREEK, creekW: 8, plain: [6.4, 8.4], low: 3.6,
    roads: [[[-60, 120], [-122, 120], [-185, 121], [-300, 120], [-460, 120], [-620, 120], [-900, 120]], [[420, 120], [520, 120], [700, 120], [900, 120]], [[180, -60], [180, -160], [180, -340], [180, -560], [180, -900]], [[180, 360], [180, 460], [180, 640], [180, 900]], [[-420, -900], [-420, -400], [-420, 100], [-420, 500], [-420, 900]], [[-900, -420], [-420, -420], [100, -420], [500, -420], [900, -420]], [[600, -900], [600, -300], [600, 300], [600, 900]]], hwy: [180, 120],
    shape(x, z, tm) { const r = Math.hypot(x, z); return [8.2 + fbm(x * .0026, z * .0026, 4) * 7 * (1 - tm) + smooth(1500, 9000, r) * 22 * (.6 + fbm(x * .0005, z * .0005, 4)), 400, 0]; },
    farm: (x, z) => 1 - smooth(300, 262, Math.max(Math.abs(x - 180) * .97, Math.abs(z - 150) * 1.08)), field: [160, 160, 0], pivot: true,
    wood: (x, z) => { const a = Math.abs(((x + 240) % 320 + 320) % 320 - 160), b = Math.abs(((z + 100) % 480 + 480) % 480 - 240), c = polyDist(x, z, MAP.creekPts).d; return Math.max(a > 156 && noise2(x * .01 + 9, z * .006) > .02 ? .9 : 0, b > 236 && noise2(x * .006, z * .01 + 5) > .1 ? .8 : 0, smooth(54, 24, c) * .85); },
    rows: ['HHHHHHHH', 'HHSSSHHH', 'HPSMSSHH', 'HHSMSPHH', 'HHSSSSHD', 'HHHHHHDD', 'HHPHHDDD'], floors: { tower: [6, 9], big: 9, mid: [3, 5], hotel: [3, 4], shop: [1, 3] },
    farms: [[-300, 200], [-520, 60], [-330, -210], [-560, -330], [40, -330], [330, -300], [520, -200], [520, 300], [300, 520], [20, 560], [-300, 430], [-560, 330], [660, 520], [-20, -520]], turbines: [[330, -520], [430, -560], [530, -520], [660, -560], [400, -640], [560, -650], [690, -420]], marks: ['watertower', 'mast', 'bridge', 'church', 'elevator', 'jacks'], mast: [470, -60], church: [72, -98], elevator: [452, 236], jacks: [[-240, 320], [-205, 352], [-520, 200], [470, 440], [540, 470], [90, -190]], water2: [452, 20],
    pal: { brick: ['#7f4a3a', '#8a5644', '#9b6a52', '#6b3d32', '#a48a6d'], stone: ['#c9bfa8', '#b5ab98', '#a89f8e'], side: ['#d8d6cd', '#c9cdca', '#cfc5ad', '#b9c1c4', '#a9b39c', '#d9d2c2', '#9aa7ad'], roofs: ['#54504c', '#4a4644', '#6a5a4c', '#3f4447'] },
    ground: { grass: [[.062, .070, .024], [.185, .172, .066]], dry: [.225, .185, .092], dryAmt: .8, soil: [.120, .090, .058] },
    trees: { n: .42, pine: () => .06, palm: () => 0, s: [.6, 1.05], street: 0 }, air: { cover: .38, wind: 8, type: .2 }, hour: 16.4, title: ['cone-tornado', 'squall-line', 'wedge-tornado', 'thunderstorm', 'landspout'],
    nat: { tornado: /^(?!.*(waterspout|volcanic|hurricane|salt|steam|ash |landfall|snowspout))/i, storm: /derecho|squall|severe thunder|supercell|mesoscale|downburst|microburst|macroburst|heat burst|haboob|black blizzard|chinook|jet stream|thundersnow/i, flood: /cloudburst|flash flood|river|hundred|slow-rise|levee|snowmelt|storm-drain|training|rain bomb|ice-jam|groundwater|freezing deluge/i, fire: /brush|grass|cornfield|orchard|wind-driven|lightning|town-edge|fire front|spot-fire|derecho|whirl/i, ice: /squall|snowfall|blizzard|whiteout|ice storm|freezing rain|sleet|black ice|flash freeze|cold wave|vortex|frost$|hard freeze|hail|roller/i, sky: /light|thunder|superbolt|positive|bolt/i, earth: /sinkhole|subsidence|heat|drought|locust|fissure|moth|bird|bat /i, quake: /tremor|moderate|swarm/i, impact: /meteorite|bolide|fireball|shower/i, chain: /drought, dust|tornado through|hail, lightning|heat dome to|four seasons|locusts/i }
  },
  {
    id: 'desert', name: 'San Calder', kind: 'Fault-line city', blurb: 'Dry hills, palm-lined streets and a live earthquake fault running past the last houses.',
    real: 'Earthquakes, wildfires, flash floods, mudslides', river: true, peak: true, lake: [-172, -88], bed: 1.1, pond: null, creek: CREEK, plain: [7.2, 12.4], low: 3.6,
    roads: [[...WEST, [-470, 150], [-620, 190], [-900, 200]], [[420, 180], [520, 185], [660, 170], [900, 180]], [[180, -60], [172, -110], [205, -170], [150, -240], [190, -310], [120, -380], [160, -460], [90, -540]], [[180, 360], [190, 470], [170, 620], [190, 900]], [[-330, 170], [-360, 60], [-440, -40], [-400, -140], [-470, -240]]], hwy: [186, 185],
    shape(x, z, tm) {
      const fz = z + 150 - .1 * x, o = 1 - tm, r = Math.hypot(x, z); let y = 8.4 + fbm(x * .004, z * .004, 5) * 9 * o; const nd = smooth(-70, -640, z); y += Math.pow(nd, 1.15) * 215 * (.30 + .95 * ridged(x * .0042 + 2, z * .0042 + 5, 5)) * o; y += smooth(-370, -768, x) * 84 * (.25 + ridged(x * .006, z * .006 + 9, 4)) * smooth(340, 40, z + 60);
      const ms = fbm(x * .0046 + 30, z * .0046, 4); y += smooth(.05, .14, ms) * (24 + fbm(x * .02, z * .02, 3) * 5) * smooth(430, 540, z) * o; // mesas to the south
      y += (-10 * Math.exp(-((fz / 13) ** 2)) + 8 * Math.exp(-(((fz + 34) / 15) ** 2))) * o * smooth(9000, 1500, r); // the fault: a trough with a pressed-up ridge beside it
      y += smooth(700, 4600, -z) * 1150 * ridged(x * .00043 + 5, z * .00043, 5) + smooth(2600, 7600, r) * 560 * ridged(x * .0005 + 1, z * .0005 + 8, 5); return [y, 400, o * smooth(-60, -160, z) + o * smooth(420, 480, z) * .6];
    },
    farm: () => 0, wood: (x, z, h) => (.16 + smooth(0, .3, fbm(x * .01 + 20, z * .01, 4)) * .55) * smooth(-40, -160, z) + .07,
    rows: ['HHHHHHHH', 'HSMMMSHH', 'HMTTMMPH', 'PMTTTMSH', 'HMMTMMSD', 'HSMMSSDD', 'HHHHPDDD'], floors: { tower: [9, 22], big: 40, mid: [3, 7], hotel: [5, 9], shop: [1, 3] },
    farms: [], turbines: [[-330, -420], [-280, -470], [-230, -430], [-390, -500], [-180, -500], [-430, -430]], marks: ['mast', 'bridge', 'jacks', 'observatory'], mast: [95, -560], observatory: [90, -556], jacks: [[-260, 330], [-222, 352], [-300, 372], [-245, 402], [480, 300], [520, 330]],
    pal: { side: ['#d9cbb0', '#d2b995', '#e0d6c4', '#c9a988', '#cdb8a4', '#e6ddcf', '#b99f82'], roofs: ['#9a5236', '#a75d3e', '#8a4a34', '#7f5442', '#6f5548'], stone: ['#cdbd9f', '#c2ac8a', '#d6cbb6', '#b89c7d'], brick: ['#a4684a', '#8c5a45', '#b78a68', '#c3a282'] },
    ground: { grass: [[.112, .090, .042], [.270, .215, .105]], dry: [.30, .232, .122], dryAmt: .7, soil: [.205, .150, .092], rock: [[.115, .078, .052], [.375, .275, .185]], forest: [[.085, .068, .036], [.150, .120, .066]], sand: [[.31, .235, .145], [.50, .39, .25]] },
    trees: { n: .62, pine: h => clamp((h - 95) / 90) * .6, palm: () => .02, s: [.2, .5], street: 2, hue: [.92, .86, .62] }, air: { cover: .16, wind: 4, fog: 1.05 }, dry: .10, hour: 16.6, title: ['strong-quake', 'santa-ana-winds', 'hillside-blowup', 'haboob', 'major-quake'],
    nat: { quake: /./, fire: /^(?!.*(peat|boreal|lava|smolder|cornfield))/i, slide: /^(?!.*(volcan|lahar|avalanche|snow|slush|serac|cornice|submarine|coastal|lake|quick-clay))/i, storm: /santa ana|haboob|sandstorm|microburst|atmospheric|downburst|heat burst|saharan|sirocco/i, flood: /cloudburst|flash|landslide-dam|storm-drain|rain bomb|mud rain|blood rain|debris/i, tornado: /dust devil|landspout|fire whirl|ember|fire tornado|smoke|salt/i, earth: /sinkhole|fissure|heat|drought|desert|asphalt|smog|bee|bat |uplift/i, sky: /dry|bolt|light/i, impact: /meteorite|bolide|fireball|shower|asteroid$/i, chain: /quake, slide|fire, then|drought|heat wave|gas leak|fire tornado|locusts/i }
  },
  {
    id: 'alpine', name: 'Hochstein', kind: 'Alpine village', blurb: 'Chalets on a cold lake, with a wall of snow and rock hanging right above them.',
    real: 'Avalanches, rockslides, blizzards, glacial floods', river: true, peak: true, lake: [200, 560], lakeSea: true, bed: -2.2, pond: null, creek: [[-420, -1500], [-330, -900], [-255, -520], [-190, -260], [-165, -70], [-150, 0], [-125, 90], [-108, 190], [-126, 300], [-118, 400], [-100, 520]], creekW: 9, plain: [5.2, 13.6], quay: 5.2, low: 3.6,
    roads: [[...WEST, [-460, 150], [-620, 180], [-900, 190]], [[420, 180], [540, 170], [680, 200], [900, 190]], [[180, -60], [172, -110], [250, -140], [170, -180], [262, -215], [176, -255], [250, -300]], [[-250, 165], [-262, 235], [-300, 310], [-420, 340]]], hwy: [1e6, 188],
    shape(x, z, tm) {
      const wl = -smin(circ(x, z, 200, 700, 330), box(x, z, 200, 540, 300, 166, 60), 60) + smooth(500, 800, Math.abs(x - 200)) * -90, o = 1 - tm, L = -wl + fbm(x * .009, z * .009, 4) * 26 * o * smooth(380, 460, z), harbour = quayAt(x, z);
      const dd = Math.max(0, box(x, z, 110, 230, 2600, 350, 170)); let y; if (L < 0) y = lerp(-40 * (1 - Math.exp(L / 80)), -7.5 * smooth(0, -5, L) - 34 * (1 - Math.exp(Math.min(0, L + 60) / 120)), harbour); else y = lerp(7.5 * (1 - Math.exp(-L / 40)), 5.2, harbour);
      const inl = smooth(10, 120, L) * o; y += inl * (3 + fbm(x * .006, z * .006, 5) * 13); y += Math.pow(smooth(0, 660, dd), 1.18) * 470 * (.40 + .82 * ridged(x * .0036 + 4, z * .0036 + 1, 6)) * o * smooth(-20, 60, L) + smooth(620, 3600, dd) * 1500 * ridged(x * .00046 + 7, z * .00046 + 3, 6); return [y, L, o * smooth(20, 90, dd)];
    },
    farm: () => 0, wood: (x, z, h) => smooth(-.05, .3, fbm(x * .008 + 60, z * .008, 4) + .42) * smooth(12, 26, h) * smooth(205, 150, h) + (h < 14 ? .05 : 0),
    rows: ['HHHHHHHH', 'HHOSSHHH', 'HHSSSOHH', 'HOSPSSHH', 'HHSSOSHH', 'HHHSHHPH', 'OOOPOOHH'], floors: { tower: [5, 7], big: 8, mid: [3, 5], hotel: [4, 6], shop: [2, 4] }, house: { h: [3.6, 5], over: 2.6, two: .75 }, shopRoof: true,
    farms: [[-300, 200], [-215, 255], [-345, 195], [-420, 230], [-520, 120]], turbines: [], marks: ['bridge', 'church', 'piers', 'boats', 'lift', 'mast'], mast: [300, -330], church: [-26, -92], lift: true, piersAt: [70, 190],
    pal: { side: ['#e6dcc6', '#cfc0a4', '#8c7056', '#6f5642', '#e9e3d6', '#7d6550', '#d9cdb4'], roofs: ['#4a3a30', '#3d3530', '#54443a', '#5b4a40'], stone: ['#ded5c2', '#cfc3aa', '#e6e0d2', '#b9a98e'], brick: ['#b5a284', '#94795f', '#d2c6ae'], hotel: ['#e8dfcc', '#dccba6', '#c9b08a'] },
    ground: { grass: [[.028, .052, .014], [.090, .128, .034]], dryAmt: .3, rock: [[.070, .072, .076], [.300, .295, .290]], snowLine: 138 }, snow: .06, sunTop: 47, ev: 1.16,
    trees: { n: 1, pine: h => h > 14 ? .97 : .55, palm: () => 0, s: [.75, 1.4], street: 1, hue: [.80, .86, .80] }, air: { cover: .34, wind: 4, waves: .14 }, hour: 10.2, title: ['powder-avalanche', 'heavy-snowfall', 'rockslide', 'blizzard', 'slab-avalanche'],
    nat: { slide: /^(?!.*(volcan|lahar|submarine|coastal|loess|quick-clay|post-fire))/i, ice: /^(?!.*(iceberg|ice shove|sea freezes|permafrost|pingo|tornado|glacier calving|new ice|baseball|softball|record))/i, storm: /foehn|bora|gale|sting|thunder|downburst/i, flood: /glacial|river|landslide-dam|snowmelt|rain-on|flash flood|lake|cloudburst|log-jam/i, wave: /lake seiche/i, quake: /tremor|moderate|strong/i, tornado: /snow devil|steam devil/i, sky: /light|thunder|bolt/i, impact: /meteorite|bolide/i, fire: /forest|lightning-sparked/i, earth: /fog|frost/i, chain: /ice storm|quake, slide/i }
  },
  {
    id: 'coast', name: 'Marais Bay', kind: 'Low hurricane coast', blurb: 'Beach hotels and bayou, hardly nine feet above the sea at its highest.',
    real: 'Hurricanes, storm surge, floods, waterspouts', sea: true, river: true, lake: [-172, -88], bed: -3.6, pond: [-172, -88, 40], creek: CREEK, plain: [2.7, 3.6], quay: 2.7, low: 2, from: -Math.PI / 2,
    roads: [[...WEST, [-460, 150], [-620, 170], [-900, 160]], [[420, 180], [520, 185], [660, 175], [900, 180]], [[180, -60], [180, -180], [150, -340], [190, -520], [180, -900]], [[-330, 170], [-370, 235], [-420, 300], [-560, 316], [-900, 316]], [[420, 300], [540, 310], [700, 312], [900, 312]]], hwy: [181, 178],
    shape(x, z, tm) {
      const o = 1 - tm, w = smooth(20, 200, box(x, z, 180, 150, 285, 245, 46)), L = 372 - z + fbm(x * .0046 + 2, z * .002, 4) * 46 * w, harbour = quayAt(x, z); let y; if (L < 0) y = lerp(-26 * (1 - Math.exp(L / 210)), -6.5 * smooth(0, -5, L) - 30 * (1 - Math.exp(Math.min(0, L + 60) / 170)), harbour); else y = lerp(2.7 * (1 - Math.exp(-L / 17)), 2.7, harbour);
      const inl = smooth(70, 130, L) * o; y += 2.3 * Math.exp(-(((L - 44) / 14) ** 2)) * o * (.6 + fbm(x * .02, z * .02, 3)); y = lerp(y, 1.35 + fbm(x * .0095 + 4, z * .0095, 5) * 4.6 + smooth(-330, -720, z) * 6, inl * .96); y += smooth(1200, 6500, -z) * 62 * (.6 + fbm(x * .0006, z * .0006, 4)); return [y, L, 0];
    },
    farm: (x, z) => smooth(-420, -520, z) * smooth(-.1, .1, noise2(x * .004, z * .004) + .15), field: [120, 90, 0], wood: (x, z, h) => smooth(.0, .22, fbm(x * .009 + 60, z * .009, 4) + .05) * smooth(1.2, 2.6, h) * .75,
    rows: ['HHHHHHHH', 'HHHSSHHH', 'HSMMMSHH', 'HPMTMSHD', 'HSMMSHDD', 'HHHHHHPD', 'OOOOODDD'], floors: { tower: [8, 16], big: 24, mid: [3, 6], hotel: [7, 14], shop: [1, 3] },
    farms: [[-300, 200], [-20, -470], [330, -560], [-420, -600]], turbines: [], marks: ['lighthouse', 'cranes', 'watertower', 'bridge', 'wheel', 'piers', 'ship', 'boats', 'mast'], mast: [470, -40],
    pal: { side: ['#e4e0d2', '#bcd0cf', '#e6cfae', '#cfd9c4', '#e3c3b4', '#d6d9dc', '#c6cfdc'], roofs: ['#7e868a', '#8c6a58', '#5e666b', '#9aa0a2', '#6f5548'], hotel: ['#ece4d6', '#e3cdb6', '#d3dfe0', '#eacfc0', '#f0ece2'] },
    ground: { grass: [[.040, .056, .018], [.125, .138, .048]], dryAmt: .5, soil: [.120, .100, .068], sand: [[.44, .37, .26], [.72, .63, .48]], beach: 'shore', marsh: true, forest: [[.050, .044, .022], [.090, .076, .042]] },
    trees: { n: .7, pine: () => .12, palm: h => h < 3.4 ? .34 : .08, s: [.5, 1.05], shore: true, street: 2, quay: 2 }, air: { cover: .42, wind: 8, fog: 1.15, waves: .5 }, hour: 15.6, title: ['category-3-hurricane', 'waterspout-parade', 'tropical-storm', 'storm-surge', 'category-4-hurricane'],
    nat: { storm: /tropical|hurricane|typhoon|hypercane|nor.easter|bomb|extratropical|squall|gale|medicane/i, wave: /surge|swell|sneaker|rogue|sisters|king tide|harbor seiche|meteotsunami|tidal bore|edge-wave|minor|moderate/i, flood: /^(?!.*(desert|glac|landslide|ice-jam|snow|log-jam|hill|black|blood|freezing))/i, tornado: /waterspout|hurricane|rain-wrapped|rope|cone|night/i, earth: /red tide|algae|dense fog|sinkhole|mayfly|wet-bulb|dead zone|salt-dome|milky|subsidence|cenote/i, slide: /coastal bluff|submarine/i, sky: /light|thunder|bolt/i, fire: /peat|smolder|oil seep/i, impact: /meteorite|ocean impact|harbor impact/i, chain: /hurricane|perfect storm/i }
  },
  {
    id: 'arctic', name: 'Nordvik Sound', kind: 'Arctic harbor', blurb: 'Painted houses at the edge of the pack ice, beside a glacier that ends in the sea.',
    real: 'Icebergs, calving glaciers, polar lows, auroras', sea: true, peak: true, bed: 0, pond: null, creek: null, plain: [5.2, 11], quay: 5.2, low: 3.6, from: -Math.PI / 2, ice: true,
    glacier: [[-640, -1500], [-560, -900], [-480, -520], [-380, -240], [-335, -20], [-335, 240]],
    roads: [[[-60, 60], [-110, 58], [-160, 90], [-175, 140]], [[420, 180], [520, 170], [640, 120], [900, 60]], [[180, -60], [172, -110], [215, -160], [160, -210], [230, -262], [290, -300]]], hwy: [1e6, 1e6],
    shape(x, z, tm) {
      const o = 1 - tm, w = smooth(10, 160, box(x, z, 180, 150, 285, 245, 46)), a = z - 372 + fbm(x * .006, z * .006, 5) * 60 * w - smooth(520, 900, x) * 150 * Math.sin(x * .0011), b = Math.min(z - 178, -186 - x) + fbm(x * .012 + 4, z * .012, 4) * 18, L = -Math.max(a, b), harbour = quayAt(x, z);
      const gd = polyDist(x, z, MAP.glacierPts).d + noise2(x * .018, z * .018) * 9, ice = smooth(128, 102, gd) * smooth(192, 182, z + noise2(x * .05, z * .02) * 9), dd = Math.max(0, box(x, z, 180, 170, 320, 250, 60));
      let y; if (L < 0) y = lerp(-40 * (1 - Math.exp(L / 90)), -7.5 * smooth(0, -5, L) - 34 * (1 - Math.exp(Math.min(0, L + 60) / 150)), harbour); else y = lerp(6 * (1 - Math.exp(-L / 30)), 5.2, harbour);
      const inl = smooth(10, 110, L) * o; y += inl * (4 + fbm(x * .007, z * .007, 5) * 16) + Math.pow(smooth(0, 700, dd), 1.15) * 300 * (.34 + .9 * ridged(x * .0044 + 14, z * .0044 + 3, 6)) * o * smooth(0, 90, L) + smooth(620, 3800, -z) * 980 * ridged(x * .00055 + 3, z * .00055, 6) * smooth(-40, 200, L);
      const up = smooth(190, -760, z); y = lerp(y, 33 + up * 170 + smooth(700, 3000, -z) * 260 + (ridged(x * .021, z * .034, 3) - .5) * 11 * (1 - up * .5) + fbm(x * .012, z * .012, 4) * 9, ice); y += 13 * Math.exp(-(((gd - 137) / 17) ** 2)) * smooth(190, 150, z) * smooth(0, 30, L) * (1 - ice); return [y, Math.max(L, ice * 60), o * (1 - ice) * smooth(20, 90, dd) * smooth(8, 40, L), ice];
    },
    farm: () => 0, wood: () => 0, rows: ['HHHHHHHH', 'HHHSHHHH', 'HHSSSHHD', 'HHSPSHDD', 'HHHSSSDD', 'HHHHHDDD', 'HHDDDDDD'], floors: { tower: [4, 6], big: 6, mid: [2, 4], hotel: [3, 4], shop: [2, 3] }, house: { h: [3.2, 4.4], over: 1, two: .5 }, shopRoof: true,
    farms: [], turbines: [[300, -290], [345, -240], [390, -290]], marks: ['lighthouse', 'cranes', 'piers', 'ship', 'boats', 'church', 'radome', 'tanks', 'bergs', 'mast'], mast: [236, -262], radome: [262, -310], church: [-26, -92], tanks: [[452, 230], [452, 262], [470, 246]], piersAt: [70, 190],
    pal: { side: ['#74382f', '#7f4338', '#a5844f', '#43545f', '#51625a', '#cfcbc0', '#6b322c', '#5b7280', '#9a6d49', '#c3bfb2'], roofs: ['#2f3438', '#3a3f44', '#4a3f3c', '#28343c'], stone: ['#b9bdbc', '#a3a9aa', '#cfcfc8'], brick: ['#74453e', '#66717a', '#8a8f8c', '#8d5a43'] },
    ground: { grass: [[.050, .046, .030], [.120, .108, .068]], dryAmt: .5, soil: [.095, .082, .066], rock: [[.052, .054, .060], [.220, .222, .230]], sand: [[.12, .115, .11], [.24, .23, .22]], snowLine: 58 }, snow: .44, freeze: .33, sunTop: 24, ev: 1.42, leaf: 0,
    trees: { n: 0, pine: () => 1, palm: () => 0, s: [.3, .5], street: -1 }, air: { cover: .5, wind: 7, fog: 1.3, waves: .3, type: .3 }, hour: 13.2, title: ['iceberg-armada', 'polar-low', 'severe-geomagnetic-storm', 'glacier-calving', 'blizzard'],
    nat: { ice: /^(?!.*(hail|icicle|megacryo|ice-block|lake-effect|ice storm and))/i, storm: /polar low|bomb|katabatic|williwaw|gale|extratropical/i, wave: /iceberg|winter swell|rogue|submarine landslide|storm surge|minor|moderate/i, slide: /avalanche|serac|cornice|slushflow|rockfall|rockslide|quick-clay/i, sky: /geomagnetic|solar|coronal|aurora/i, tornado: /snowspout|snow devil|steam devil/i, earth: /fog|methane|bird/i, fire: /boreal/i, flood: /glacial|ice-jam/i, quake: /tremor|moderate/i, impact: /meteorite|bolide|earth-grazing/i, chain: /solar storm/i }
  }
];

export let MAP = MAPS[0], VOLC = MAPS[0].volc, RIVER = MAPS[0].creek, ROADS = [];
export function setMap(id) {
  MAP = MAPS.find(m => m.id === id) || MAPS[0]; MAP.creekPts = MAP.creek ? spline(MAP.creek, 12) : null; MAP.glacierPts = MAP.glacier ? spline(MAP.glacier, 12) : null; ROADS = MAP.roads.map(r => spline(r, 12));
  RIVER = MAP.creek ? MAP.creek.filter(p => Math.abs(p[0]) < 700 && p[1] > -300 && p[1] < 420) : []; VOLC = MAP.volc || { x: 0, z: -600, r: 300, rim: 0 }; return MAP;
}
export const setPeak = (x, z) => { if (!MAP.volc) VOLC = { x, z, r: 300, rim: 0 }; };
setMap('island');

// Could it happen here at all? A tsunami needs a sea, a surge needs a coast, an eruption needs a volcano.
export function stepOk({ k, p }, d, m = MAP) {
  if (k === 'wave' || k === 'berg' || k === 'bloom') return !!m.sea; if (k === 'storm' && p.s) return !!m.sea; if (k === 'volc') return !!m.volcano || !!p.vent && (d.cat === 'end' || m.id !== 'coast' && m.id !== 'plains');
  if (k === 'slide') return !!m.peak || !p.peak && m.id !== 'plains' && (m.id !== 'coast' || /coastal|submarine/i.test(d.name)); if (k === 'rock') return !!m.peak; if (k === 'flood' && p.src === 'river') return !!m.river; if (k === 'flood' && p.src === 'lake') return !!m.lake; return true;
}
export const possible = (d, m = MAP) => d.steps.every(s => s.opt || stepOk(s, d, m));
// Is this one of the places where it really happens?
export const natural = (d, m = MAP) => (d.cat === 'end' || !!m.nat[d.cat]?.test(d.name)) && (m.volcano || !/island/i.test(d.name)) && possible(d, m);
export const homes = d => { const n = MAPS.filter(m => natural(d, m)); return n.length ? n : MAPS.filter(m => possible(d, m)); };
