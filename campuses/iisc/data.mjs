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

export const summary = (out) => [`map2019 numbers on ${out.buildings.filter(b => b.map2019).length} buildings`];
