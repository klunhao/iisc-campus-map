// The trees the engine knows and which of them a campus gets (owner: nature). No three.js.
//
// SPECIES is the catalogue: each entry is one of the thirteen tree models (geom.js) at a size,
// with its greens and flowers (palette.natureRefiner.leaf / .bloom keys).
//   model: unit geometry in geom.js; r: crown radius range (m); h: height factor range;
//   leaf / bloom: palette keys; inBloom: the share of trees in flower; petals: false = sheds none
//
// treeRules(data) answers what grows where on the active campus, by rule:
//   1. the climate band (climate.js: the pack's `climate`, else its latitude) picks a mix per
//      zone: mapped trees, avenues, open land, woods, gardens, the rows beside buildings, and
//      the woods and parks outside;
//   2. a road named after a tree ("Jacaranda Walk", "Palm Drive") is an avenue of that tree;
//   3. a mapped tree that carries OSM tags (species, genus, leaf_type) is that tree;
//   4. the pack's style.json `trees` overrides any of it (PACKS.md).
import { pack } from '../../pack.js';
import { climateBand } from '../climate.js';

export const SPECIES = {
  // --- tropical and subtropical
  rain:       { model: 'rain',       r: [8.0, 11.5], h: [0.82, 1.0],  leaf: 'rain' },
  banyan:     { model: 'rain',       r: [9.0, 12.5], h: [0.8, 0.95],  leaf: 'banyan' },
  gulmohar:   { model: 'gulmohar',   r: [5.4, 7.4],  h: [0.9, 1.1],   leaf: 'gulmohar', bloom: 'gulmohar', inBloom: 0.25 },
  parkia:     { model: 'gulmohar',   r: [6.0, 8.0],  h: [1.0, 1.2],   leaf: 'parkia', bloom: 'parkia', inBloom: 0.15 },
  copperpod:  { model: 'dome',       r: [4.2, 5.6],  h: [0.82, 0.98], leaf: 'copperpod', bloom: 'copperpod', inBloom: 0.2 },
  mahogany:   { model: 'dome',       r: [4.2, 5.8],  h: [0.95, 1.15], leaf: 'mahogany' },
  mango:      { model: 'dome',       r: [4.0, 5.5],  h: [0.78, 0.92], leaf: 'mango' },
  madhuca:    { model: 'dome',       r: [4.0, 5.4],  h: [0.85, 1.0],  leaf: 'madhuca' },
  neem:       { model: 'dome',       r: [3.4, 4.8],  h: [0.95, 1.15], leaf: 'neem' },
  small:      { model: 'dome',       r: [2.3, 3.3],  h: [0.9, 1.1],   leaf: 'neem' },
  arjuna:     { model: 'oval',       r: [4.0, 5.2],  h: [1.0, 1.2],   leaf: 'arjuna' },
  tabebuia:   { model: 'oval',       r: [3.0, 4.2],  h: [0.95, 1.15], leaf: 'tabebuia', bloom: 'tabebuia', inBloom: 0.2 },
  tabebuiaY:  { model: 'oval',       r: [2.8, 3.8],  h: [0.95, 1.1],  leaf: 'tabebuia', bloom: 'copperpod', inBloom: 0.2 },
  bauhinia:   { model: 'oval',       r: [2.8, 3.8],  h: [0.9, 1.05],  leaf: 'bauhinia', bloom: 'bauhinia', inBloom: 0.15 },
  javanica:   { model: 'airy',       r: [3.8, 5.0],  h: [0.95, 1.1],  leaf: 'javanica', bloom: 'javanica', inBloom: 0.25 },
  jacaranda:  { model: 'airy',       r: [3.6, 4.8],  h: [0.95, 1.15], leaf: 'jacaranda', bloom: 'jacaranda', inBloom: 0.2 },
  ashoka:     { model: 'column',     r: [1.3, 1.8],  h: [0.9, 1.1],   leaf: 'ashoka' },
  silveroak:  { model: 'silveroak',  r: [2.6, 3.4],  h: [0.9, 1.1],   leaf: 'silveroak', bloom: 'silveroak', inBloom: 0.15, petals: false },
  eucalyptus: { model: 'eucalyptus', r: [3.0, 3.8],  h: [0.95, 1.15], leaf: 'eucalyptus' },
  casuarina:  { model: 'casuarina',  r: [2.2, 2.8],  h: [0.9, 1.1],   leaf: 'casuarina' },
  badam:      { model: 'tiered',     r: [4.4, 5.8],  h: [0.9, 1.05],  leaf: 'badam', bloom: 'badam', inBloom: 0.4, petals: false },
  kadamba:    { model: 'tiered',     r: [5.0, 6.4],  h: [1.05, 1.25], leaf: 'kadamba', bloom: 'kadamba', inBloom: 0.15 },
  coconut:    { model: 'coconut',    r: [2.3, 2.9],  h: [0.95, 1.35], leaf: 'palm' },
  royal:      { model: 'royal',      r: [2.2, 2.6],  h: [1.0, 1.2],   leaf: 'palm' },
  tala:       { model: 'tala',       r: [2.4, 3.0],  h: [0.95, 1.2],  leaf: 'tala' },
  // --- temperate and cold: the same models at other sizes, in their own greens
  oak:        { model: 'dome',       r: [5.0, 7.2],  h: [0.85, 1.0],  leaf: 'oak' },
  maple:      { model: 'dome',       r: [4.0, 5.6],  h: [0.95, 1.12], leaf: 'maple' },
  plane:      { model: 'dome',       r: [5.2, 7.0],  h: [1.0, 1.2],   leaf: 'plane' },
  chestnut:   { model: 'dome',       r: [4.6, 6.2],  h: [0.95, 1.1],  leaf: 'chestnut', bloom: 'chestnut', inBloom: 0.2 },
  hawthorn:   { model: 'dome',       r: [2.2, 3.2],  h: [0.9, 1.1],   leaf: 'maple', bloom: 'chestnut', inBloom: 0.15 },
  beech:      { model: 'oval',       r: [4.4, 5.8],  h: [1.05, 1.25], leaf: 'beech' },
  linden:     { model: 'oval',       r: [3.6, 4.8],  h: [1.0, 1.2],   leaf: 'linden' },
  cherry:     { model: 'oval',       r: [2.8, 3.8],  h: [0.9, 1.05],  leaf: 'cherry', bloom: 'cherry', inBloom: 0.3 },
  magnolia:   { model: 'oval',       r: [2.6, 3.4],  h: [0.9, 1.05],  leaf: 'cherry', bloom: 'magnolia', inBloom: 0.25 },
  rowan:      { model: 'oval',       r: [2.4, 3.2],  h: [0.95, 1.1],  leaf: 'birch', bloom: 'rowan', inBloom: 0.3, petals: false },
  birch:      { model: 'airy',       r: [2.8, 3.8],  h: [1.1, 1.3],   leaf: 'birch' },
  larch:      { model: 'casuarina',  r: [2.6, 3.2],  h: [0.95, 1.15], leaf: 'birch' },
  poplar:     { model: 'column',     r: [1.7, 2.3],  h: [1.25, 1.5],  leaf: 'poplar' },
  yew:        { model: 'column',     r: [1.2, 1.6],  h: [0.7, 0.9],   leaf: 'cypress' },
  pine:       { model: 'casuarina',  r: [2.6, 3.4],  h: [0.9, 1.1],   leaf: 'pine' },
  spruce:     { model: 'silveroak',  r: [2.4, 3.2],  h: [0.95, 1.2],  leaf: 'spruce' },
  fir:        { model: 'tiered',     r: [3.0, 4.0],  h: [1.2, 1.45],  leaf: 'spruce' },
  // --- mediterranean and dry
  olive:      { model: 'dome',       r: [2.4, 3.4],  h: [0.8, 0.95],  leaf: 'olive' },
  holmOak:    { model: 'dome',       r: [4.2, 5.8],  h: [0.85, 1.0],  leaf: 'holmOak' },
  stonePine:  { model: 'rain',       r: [4.6, 6.4],  h: [1.0, 1.2],   leaf: 'stonePine' },
  cypress:    { model: 'column',     r: [1.2, 1.7],  h: [1.3, 1.6],   leaf: 'cypress' },
  acacia:     { model: 'gulmohar',   r: [4.0, 5.6],  h: [0.8, 0.95],  leaf: 'acacia' },
  mesquite:   { model: 'airy',       r: [3.0, 4.2],  h: [0.8, 0.95],  leaf: 'mesquite' },
  paloVerde:  { model: 'airy',       r: [2.8, 3.8],  h: [0.85, 1.0],  leaf: 'mesquite', bloom: 'copperpod', inBloom: 0.3 },
  tamarisk:   { model: 'casuarina',  r: [2.2, 2.8],  h: [0.8, 0.95],  leaf: 'olive' },
  datePalm:   { model: 'royal',      r: [2.4, 2.9],  h: [0.85, 1.05], leaf: 'palm' },
  fanPalm:    { model: 'tala',       r: [2.0, 2.5],  h: [1.1, 1.45],  leaf: 'tala' },
};
// An avenue named after its flowering tree is mostly in flower: `<species>Avenue`, the same tree
// with most of them out. Elsewhere only a few of each are, so the canopy reads green with the
// odd tree in colour, not confetti.
for (const k of Object.keys(SPECIES)) if (SPECIES[k].bloom && SPECIES[k].petals !== false) SPECIES[k + 'Avenue'] = { ...SPECIES[k], inBloom: 0.8 };

// --- the mix per climate band: [[species, weight], ...] per zone -------------------------------
// rowTall: the pair planted in short rows beside some buildings (the first three times in four);
// rowSlim: the narrow tree of the longer, closer rows; conifer / palm: what a mapped tree tagged
// leaf_type=needleleaved / palm becomes; density: how much of the open land, woods and gardens
// is planted (1 = a forest campus).
const MIX = {
  tropical: {
    mapped: [['rain', 4], ['mahogany', 2], ['neem', 2], ['gulmohar', 1.5], ['copperpod', 1], ['tabebuia', 1], ['mango', 1]],
    avenue: [['rain', 40], ['mahogany', 22], ['neem', 18], ['gulmohar', 10], ['arjuna', 10]],
    open: [['neem', 16], ['rain', 14], ['mahogany', 12], ['mango', 10], ['small', 8], ['copperpod', 4], ['gulmohar', 4], ['tabebuia', 3], ['jacaranda', 2], ['ashoka', 3], ['eucalyptus', 4], ['badam', 3], ['coconut', 3]],
    wood: [['rain', 20], ['mahogany', 18], ['neem', 14], ['mango', 10], ['banyan', 4], ['eucalyptus', 8], ['arjuna', 6], ['copperpod', 3], ['gulmohar', 3], ['kadamba', 2], ['silveroak', 6]],
    garden: [['small', 18], ['tabebuia', 6], ['jacaranda', 4], ['bauhinia', 4], ['neem', 8], ['copperpod', 4], ['ashoka', 4], ['gulmohar', 3], ['coconut', 7], ['rain', 4], ['mango', 4], ['royal', 3]],
    ctxWood: [['rain', 4], ['mahogany', 3], ['neem', 3], ['eucalyptus', 2], ['mango', 2], ['banyan', 1]],
    ctxPark: [['neem', 3], ['rain', 3], ['copperpod', 1.2], ['tabebuia', 1], ['arjuna', 1], ['coconut', 0.8]],
    rowTall: ['coconut', 'royal'], rowSlim: 'ashoka', conifer: 'casuarina', palm: 'coconut',
    density: { open: 1, wood: 1, garden: 1 },
  },
  arid: {
    mapped: [['datePalm', 3], ['acacia', 3], ['mesquite', 2], ['eucalyptus', 1], ['neem', 1]],
    avenue: [['datePalm', 32], ['acacia', 22], ['eucalyptus', 16], ['neem', 10], ['tamarisk', 10], ['fanPalm', 10]],
    open: [['acacia', 18], ['mesquite', 14], ['datePalm', 8], ['eucalyptus', 6], ['olive', 6], ['tamarisk', 6], ['small', 6], ['paloVerde', 4]],
    wood: [['acacia', 22], ['mesquite', 18], ['eucalyptus', 14], ['tamarisk', 10], ['olive', 6]],
    garden: [['datePalm', 10], ['small', 10], ['olive', 8], ['paloVerde', 6], ['jacaranda', 3], ['fanPalm', 5], ['acacia', 5], ['cypress', 4]],
    ctxWood: [['acacia', 4], ['mesquite', 3], ['eucalyptus', 2], ['tamarisk', 2]],
    ctxPark: [['datePalm', 3], ['acacia', 3], ['olive', 2], ['eucalyptus', 1]],
    rowTall: ['datePalm', 'fanPalm'], rowSlim: 'cypress', conifer: 'tamarisk', palm: 'datePalm',
    density: { open: 0.4, wood: 0.7, garden: 0.85 },
  },
  mediterranean: {
    mapped: [['plane', 3], ['holmOak', 2], ['olive', 2], ['stonePine', 2], ['jacaranda', 1], ['eucalyptus', 1], ['fanPalm', 1]],
    avenue: [['plane', 28], ['stonePine', 18], ['holmOak', 14], ['jacaranda', 12], ['fanPalm', 10], ['cypress', 10], ['eucalyptus', 8]],
    open: [['holmOak', 14], ['olive', 12], ['stonePine', 12], ['plane', 10], ['pine', 8], ['eucalyptus', 8], ['cypress', 6], ['hawthorn', 6], ['jacaranda', 3], ['fanPalm', 3], ['datePalm', 2]],
    wood: [['holmOak', 22], ['stonePine', 18], ['pine', 16], ['eucalyptus', 12], ['olive', 8], ['cypress', 6], ['plane', 6]],
    garden: [['hawthorn', 12], ['olive', 10], ['cypress', 8], ['jacaranda', 5], ['magnolia', 4], ['datePalm', 4], ['fanPalm', 4], ['holmOak', 4], ['cherry', 3]],
    ctxWood: [['holmOak', 4], ['stonePine', 3], ['pine', 3], ['eucalyptus', 2]],
    ctxPark: [['plane', 3], ['holmOak', 3], ['olive', 2], ['jacaranda', 1], ['fanPalm', 1]],
    rowTall: ['fanPalm', 'datePalm'], rowSlim: 'cypress', conifer: 'pine', palm: 'fanPalm',
    density: { open: 0.75, wood: 0.9, garden: 1 },
  },
  temperate: {
    mapped: [['oak', 3], ['maple', 3], ['linden', 2], ['plane', 2], ['chestnut', 1], ['cherry', 1], ['birch', 1]],
    avenue: [['plane', 32], ['linden', 26], ['maple', 22], ['oak', 12], ['chestnut', 8]],
    open: [['oak', 16], ['maple', 14], ['linden', 10], ['beech', 8], ['birch', 8], ['pine', 8], ['hawthorn', 8], ['plane', 6], ['spruce', 5], ['cherry', 4], ['chestnut', 4], ['poplar', 3]],
    wood: [['oak', 22], ['beech', 18], ['maple', 14], ['pine', 12], ['birch', 10], ['spruce', 8], ['linden', 6], ['chestnut', 4]],
    garden: [['hawthorn', 16], ['cherry', 8], ['maple', 8], ['birch', 6], ['magnolia', 4], ['linden', 4], ['yew', 4], ['spruce', 3], ['chestnut', 3]],
    ctxWood: [['oak', 4], ['beech', 3], ['pine', 3], ['maple', 2], ['birch', 2]],
    ctxPark: [['maple', 3], ['linden', 3], ['oak', 2], ['cherry', 1], ['birch', 1]],
    rowTall: ['birch', 'poplar'], rowSlim: 'yew', conifer: 'pine', palm: 'fanPalm',
    density: { open: 0.9, wood: 1, garden: 1 },
  },
  cold: {
    mapped: [['birch', 3], ['spruce', 3], ['pine', 2], ['maple', 2], ['linden', 1], ['rowan', 1]],
    avenue: [['birch', 30], ['linden', 25], ['maple', 20], ['spruce', 15], ['larch', 10]],
    open: [['spruce', 18], ['pine', 16], ['birch', 16], ['maple', 8], ['larch', 6], ['rowan', 6], ['poplar', 6], ['hawthorn', 6]],
    wood: [['spruce', 30], ['pine', 24], ['birch', 18], ['larch', 8], ['fir', 8], ['poplar', 6]],
    garden: [['rowan', 10], ['birch', 10], ['hawthorn', 10], ['spruce', 6], ['maple', 6], ['yew', 4], ['cherry', 3]],
    ctxWood: [['spruce', 4], ['pine', 4], ['birch', 3], ['larch', 1]],
    ctxPark: [['birch', 3], ['maple', 3], ['spruce', 2], ['rowan', 1]],
    rowTall: ['birch', 'larch'], rowSlim: 'yew', conifer: 'spruce', palm: 'spruce',
    density: { open: 0.85, wood: 1, garden: 0.9 },
  },
};

// --- trees by name: road names ("Oak Lane") and OSM genus / species tags ---------------------------
// [pattern, species]. NAMES are common names, safe to look for in a road's name; GENUS adds the
// botanical names, looked for only in a mapped tree's tags.
const NAMES = [
  [/silver\s*oak/, 'silveroak'], [/holm\s*oak|live\s*oak/, 'holmOak'], [/stone\s*pine|umbrella\s*pine/, 'stonePine'],
  [/fan\s*palm/, 'fanPalm'], [/date\s*palm/, 'datePalm'], [/coconut/, 'coconut'], [/royal\s*palm/, 'royal'], [/palmyra/, 'tala'],
  [/gulmohar|flame\s*tree|flamboyant/, 'gulmohar'], [/rain\s*tree/, 'rain'], [/banyan|peepal/, 'banyan'],
  [/jacaranda/, 'jacaranda'], [/tabebuia|trumpet\s*tree/, 'tabebuia'], [/bauhinia|orchid\s*tree/, 'bauhinia'], [/javanica|cassia/, 'javanica'],
  [/copper\s*pod/, 'copperpod'], [/mahogany/, 'mahogany'], [/\bmango/, 'mango'], [/\bneem\b/, 'neem'],
  [/arjuna/, 'arjuna'], [/\bbadam\b|almond/, 'badam'], [/kadamba?\b/, 'kadamba'], [/\bparkia\b/, 'parkia'], [/madhuca|mahua/, 'madhuca'],
  [/ashoka/, 'ashoka'], [/eucalyptus|gum\s*tree/, 'eucalyptus'], [/casuarina|she-?oak/, 'casuarina'],
  [/\bolives?\b/, 'olive'], [/cypress|juniper/, 'cypress'], [/acacia|wattle/, 'acacia'], [/mesquite/, 'mesquite'], [/palo\s*verde/, 'paloVerde'], [/tamarisk/, 'tamarisk'],
  [/\boaks?\b/, 'oak'], [/\bmaples?\b/, 'maple'], [/sycamore|plane\s*tree/, 'plane'], [/chestnut/, 'chestnut'], [/hawthorn/, 'hawthorn'],
  [/\bbeech|\belms?\b|hornbeam/, 'beech'], [/\blindens?\b|lime\s*tree/, 'linden'], [/cherry/, 'cherry'], [/magnolia/, 'magnolia'], [/\browan/, 'rowan'],
  [/\bbirch|\baspen|\balders?\b|\bwillows?\b/, 'birch'], [/\blarch/, 'larch'], [/\bpoplars?\b/, 'poplar'], [/\byews?\b/, 'yew'],
  [/\bpines?\b|\bcedars?\b/, 'pine'], [/\bspruce|redwood|sequoia/, 'spruce'], [/\bfirs?\b/, 'fir'], [/\bpalms?\b/, 'palm'],
];
const GENUS = [
  [/grevillea/, 'silveroak'], [/quercus\s+(ilex|agrifolia|virginiana|suber)/, 'holmOak'], [/pinus\s+pinea/, 'stonePine'],
  [/washingtonia|livistona|sabal/, 'fanPalm'], [/phoenix/, 'datePalm'], [/cocos/, 'coconut'], [/roystonea|syagrus|archontophoenix/, 'royal'], [/borassus/, 'tala'],
  [/delonix/, 'gulmohar'], [/samanea|albizia/, 'rain'], [/ficus/, 'banyan'], [/handroanthus/, 'tabebuia'], [/peltophorum/, 'copperpod'],
  [/swietenia|khaya/, 'mahogany'], [/mangifera/, 'mango'], [/azadirachta|melia/, 'neem'], [/terminalia\s+arjuna/, 'arjuna'], [/terminalia/, 'badam'],
  [/neolamarckia/, 'kadamba'], [/polyalthia|monoon/, 'ashoka'], [/corymbia/, 'eucalyptus'], [/olea/, 'olive'], [/cupressus|juniperus|thuja/, 'cypress'],
  [/vachellia|senegalia/, 'acacia'], [/prosopis/, 'mesquite'], [/parkinsonia/, 'paloVerde'], [/tamarix/, 'tamarisk'],
  [/quercus/, 'oak'], [/\bacer\b|liquidambar/, 'maple'], [/platanus/, 'plane'], [/aesculus|castanea/, 'chestnut'], [/crataegus|malus|pyrus/, 'hawthorn'],
  [/fagus|ulmus|carpinus|zelkova/, 'beech'], [/tilia|fraxinus/, 'linden'], [/prunus/, 'cherry'], [/sorbus/, 'rowan'],
  [/betula|alnus|salix/, 'birch'], [/larix/, 'larch'], [/populus/, 'poplar'], [/taxus/, 'yew'],
  [/pinus|cedrus/, 'pine'], [/picea/, 'spruce'], [/abies|araucaria/, 'fir'], [/arecaceae/, 'palm'],
];
function wordSpecies(text, rules, lists) {
  const s = String(text || '').toLowerCase();
  if (!s) return null;
  for (const list of lists) for (const [re, sp] of list) if (re.test(s)) return sp === 'palm' ? rules.palm : sp;
  return null;
}
const MODELS = new Set(['rain', 'gulmohar', 'dome', 'oval', 'airy', 'column', 'silveroak', 'eucalyptus', 'casuarina', 'tiered', 'coconut', 'royal', 'tala']);

const tables = ['mapped', 'avenue', 'open', 'wood', 'garden', 'ctxWood', 'ctxPark'];
const known = (sp) => typeof sp === 'string' && !!SPECIES[sp];
// a pack's table with the species the engine does not know left out (and said so, once)
function checked(table, fallback, what) {
  if (!Array.isArray(table)) return fallback;
  const ok = table.filter((e) => Array.isArray(e) && known(e[0]) && e[1] > 0);
  if (ok.length !== table.length) console.warn(`style.json trees.${what}: unknown species left out:`, table.filter((e) => !ok.includes(e)).map((e) => e && e[0]).join(', '));
  return ok.length ? ok : fallback;
}

/**
 * The planting rules of the active pack:
 *   { band, mapped, avenue, open, wood, garden, ctxWood, ctxPark, rowTall, rowSlim, conifer, palm, density,
 *     keepClear, avenueOf(roadName) -> species | null, mappedOf(tags) -> species | null }
 */
export function treeRules(data = null) {
  const T = pack.style?.trees || {};
  const band = climateBand(data), base = MIX[band] || MIX.temperate;
  // a pack may add species of its own (the same fields as SPECIES, on an engine model)
  for (const [k, v] of Object.entries(T.species || {})) {
    if (!SPECIES[k] && v && MODELS.has(v.model) && Array.isArray(v.r) && Array.isArray(v.h)) SPECIES[k] = v;
  }
  const R = { band, rowTall: base.rowTall, rowSlim: base.rowSlim, conifer: base.conifer, palm: base.palm, density: { ...base.density, ...(T.density || {}) } };
  for (const k of tables) R[k] = checked(T.mix?.[k], base[k], `mix.${k}`);
  if (Array.isArray(T.rowTall) && T.rowTall.length === 2 && T.rowTall.every(known)) R.rowTall = T.rowTall;
  if (known(T.rowSlim)) R.rowSlim = T.rowSlim;
  // roads named after a tree: the pack's own spellings first, then the engine's tree words
  const own = (T.avenues || []).filter((e) => Array.isArray(e) && known(e[1])).map(([re, sp]) => [new RegExp(re, 'i'), sp]);
  R.avenueOf = (name) => {
    if (!name) return null;
    for (const [re, sp] of own) if (re.test(name)) return sp;
    if (T.avenueWords === false) return null;
    const sp = wordSpecies(name, R, [NAMES]);
    return sp ? (SPECIES[sp + 'Avenue'] ? sp + 'Avenue' : sp) : null;
  };
  // a mapped tree's OSM tags ({ species, genus, taxon, leaf_type }) or null
  R.mappedOf = (tags) => {
    if (!tags || typeof tags !== 'object') return null;
    const sp = wordSpecies([tags.species, tags['species:en'], tags.taxon, tags.genus, tags['genus:en']].filter(Boolean).join(' '), R, [GENUS, NAMES]);
    if (sp) return sp;
    if (tags.leaf_type === 'needleleaved') return R.conifer;
    if (tags.leaf_type === 'palm') return R.palm;
    return null;
  };
  R.keepClear = Array.isArray(T.keepClear) ? T.keepClear : [];
  return R;
}

/**
 * Ground kept free of trees (style.json trees.keepClear), as { ring, holes } areas and
 * { line, halfWidth } strips: [{ area: <area id> }] and [{ from: <building id>, to: <poi id>, halfWidth }]
 * (the strip between a building and a monument in front of it).
 */
export function clearings(data, rules) {
  const out = { areas: [], strips: [] };
  for (const c of rules.keepClear || []) {
    if (c.area) { const a = (data.areas || []).find((q) => q.id === c.area); if (a) out.areas.push(a); }
    if (c.from && c.to) {
      const b = (data.buildings || []).find((q) => q.id === c.from), p = (data.pois || []).find((q) => q.id === c.to);
      if (b && p) out.strips.push({ line: [b.centroid, p.at], halfWidth: c.halfWidth || 20 });
    }
  }
  return out;
}
