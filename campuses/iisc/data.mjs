// Build hooks for IISc (read by tools/campus.mjs build; the hook list is in tools/lib/pack.mjs).
// Everything here is knowledge of this campus: its local names and its official maps.

// Names only this campus uses, per building kind and per use (lowercase, tried next to the general words).
export const words = {
  kind: {
    amenity: /nesara|little elly|vidyalaya|sarvam|bsnl/,
    residential: /\bblock\b/,                              // hostel and quarters blocks
  },
  use: {
    food: /nesara|prakruti|nisarga|sarvam/,
    hostel: /\bblock\b|ashwini|bharani|krithika|mrigasira|rohini|married apartments|studio apartments/,
  },
};

// Abbreviations in everyday use on campus (road names like "CAOS Road" confirm them).
export const shorts = [
  [/^department of aerospace engineering$/i, 'AE'], [/^mechanical engineering$/i, 'ME'], [/^centre for atmospheric and oceanic sciences$/i, 'CAOS'],
  [/^centre for sustainable technologies/i, 'CST'], [/^centre for contemporary studies$/i, 'CCS'], [/^jrd tata memorial library$/i, 'Library'],
  [/^department of management studies$/i, 'DoMS'], [/^combustion, gasification and propulsion laboratory$/i, 'CGPL'], [/^kendriya vidyalaya iisc$/i, 'KV'],
  [/^centre for infectious disease/i, 'CIDR'], [/^post doctoral \(pd\) block$/i, 'PD Block'],
];

// overrides.json entries carry their numbers on the 2019 official map (kept on gates and buildings).
export const overrideFields = ['map2019'];

// ---------- use: the categories of the official map's index ----------
// The 2019 map (iisc.ac.in, ref/maps.md) numbers its places in groups; a building carrying
// map2019 numbers takes the group most of its numbers are in (ties: the first number). Academic
// numbers also give the division. Buildings without numbers go by the general rules.
const USE_RANGES = [   // [from, to, use, division]
  [1, 8, 'academic', 'Biological Sciences'], [9, 14, 'academic', 'Chemical Sciences'], [15, 18, 'academic', 'Electrical Sciences'],
  [19, 29, 'academic', 'Interdisciplinary Research'], [30, 40, 'academic', 'Mechanical Sciences'], [41, 46, 'academic', 'Physical and Mathematical Sciences'],
  [47, 53, 'office'], [54, 80, 'academic', 'Centres, labs and facilities'], [81, 91, 'hall'], [92, 100, 'office'], [101, 120, 'hostel'],
  [121, 126, 'club'], [127, 136, 'amenity'], [137, 139, 'bank'], [140, 149, 'food'], [150, 157, 'sports'], [158, 163, 'guest'], [164, 166, 'housing'],
];
const OFFICE_2019 = new Set([55, 58, 59, 71, 72, 75, 80]);   // offices among the centres and labs
function use2019(n) {
  if (OFFICE_2019.has(n)) return { use: 'office' };
  for (const [a, z, use, division] of USE_RANGES) if (n >= a && n <= z) return { use, division };
  return null;
}
export function use(b) {
  const nums = (b.map2019 || []).map(Number).filter(Number.isFinite);
  if (!nums.length) return null;
  const hits = nums.map(use2019).filter(Boolean), count = new Map();
  for (const h of hits) count.set(h.use, (count.get(h.use) || 0) + 1);
  let best = null;
  for (const h of hits) if (!best || count.get(h.use) > count.get(best.use)) best = h;
  if (!best) return null;
  const divs = hits.filter(h => h.use === best.use && h.division).map(h => h.division);
  return { use: best.use, division: divs[0] || null };
}

// ---------- labels ----------
export const labels = {
  // always shown (priority 1): the places people navigate by
  always: /^(main building|jrd tata memorial library|jn tata auditorium|centenary visitors house|iisc gymkhana|department of physics|division of biological sciences|department of aerospace engineering|new hostel complex|kendriya vidyalaya iisc|supercomputer education and research centre|centre for nano science and engineering)/i,
  areaAlways: /jubilee garden|centenary pond|cricket ground/i,
  areaSkip: /quarters|bazaar/i,          // named landuse patches that are not places
  areaClose: /^Bamboo$/,                 // a big grove, labelled only close up
  memorial: /tata/i,                     // the founder's statue
};

// ---------- the Gymkhana side of C V Raman Road ----------
// The aerial (Google satellite, looked at only; ref/landmarks.md §5) shows this corner as woodland
// with clearings for the grounds, where OSM maps only a park: these woods let the planting rules
// fill it. Outlines on a 10 m campus grid, kept 4 m inside the campus wall; ±5 m.
const GYM_WOODS = [
  // between the football ground and C V Raman Road, west of the tennis courts
  [[-618, -390], [-556, -429], [-525, -447], [-525, -451], [-618, -451]],
  // west of Casuarina Marg, round and south of the PD Block
  [[-629, -478], [-629, -562], [-640, -585], [-660, -596], [-690, -540], [-716, -492], [-716, -478]],
  // south of the hockey ground down to the Student Amenities Centre
  [[-590, -614], [-516, -614], [-512, -640], [-514, -684], [-540, -684], [-566, -628], [-590, -630]],
  // between the tennis courts, the track's galleries and the road
  [[-458, -486], [-400, -520], [-378, -533], [-392, -545], [-420, -536], [-458, -533]],
];
// OSM's turf pitches, set to the edges the aerial shows (its football ring stops 13 m short of the
// east end), so the markings and the planting match the turf (landmarks/gymkhana.js TURF)
const GYM_PITCHES = {
  w1319188526: [[-607, -524], [-507, -524], [-507, -470], [-607, -470]],
  w26983364: [[-605, -585], [-513, -585], [-513, -530], [-605, -530]],
};

const ccw = (r) => (r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? r : [...r].reverse());

// The cricket ground's cage stands on the running track's outer edge (landmarks/gymkhana.js NETS).
// OSM's cricket area (w27286098) is a rough ring 0.9-1.04 of that edge; set it to the cage line, so
// the engine keeps lamps, benches and trees off the track as it does off any pitch. The service
// road w37930010 west of the oval runs 2-4 m from the track's edge in OSM, its 4.5 m surface over
// the cage; the aerial shows the paving just outside it [looked]. Push it to at least 5 m out.
import { GYM, gymkhanaInPlace, OVAL, NETS, ellipse } from './landmarks/gymkhana.js';
const CAGE = () => ccw(ellipse(OVAL.a + NETS.ovalAt, OVAL.b + NETS.ovalAt, { n: 96 }));
function clearOfTrack(line, min) {
  const [cx, cy] = OVAL.c, dense = [];
  for (let i = 0; i < line.length; i++) {
    const p = line[i], q = line[i + 1]; dense.push(p);
    if (!q) break;
    const n = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4);
    for (let j = 1; j < n; j++) dense.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]);
  }
  return dense.map(([x, y]) => {
    const dx = x - cx, dy = y - cy, k = Math.hypot(dx / OVAL.a, dy / OVAL.b), r = Math.hypot(dx, dy);
    const out = r - r / k;                                      // metres outside the track's edge, along the radius
    return out >= min ? [x, y] : [cx + (dx / r) * (r / k + min), cy + (dy / r) * (r / k + min)];
  }).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}

export function enrich(out, { warn = console.warn } = {}) {
  if (!gymkhanaInPlace(out.areas)) {
    warn('Gymkhana cricket ground missing or displaced. Skipping grounds adjustments.');
    return;
  }
  GYM_WOODS.forEach((ring, i) => out.areas.push({ id: `x_gym_wood${i + 1}`, kind: 'wood', name: null, ring: ccw(ring), holes: [] }));
  for (const a of out.areas) if (GYM_PITCHES[a.id]) a.ring = GYM_PITCHES[a.id];
  for (const a of out.areas) if (a.id === GYM.cricket) a.ring = CAGE();
  for (const r of out.roads) if (r.id === 'w37930010') r.line = clearOfTrack(r.line, 5);
}

export const summary = (out) => [`map2019 numbers on ${out.buildings.filter(b => b.map2019).length} buildings`];
