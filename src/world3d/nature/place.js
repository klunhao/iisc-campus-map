// Where things grow (owner: nature). Pure data in, plain arrays out: no three.js here.
// A 2 m occupancy grid keeps trunks out of buildings, off roads and off pitches; a
// spatial hash keeps canopies from piling up. Everything is seeded, so the campus
// looks the same on every load.
//
// Species: IISc's roads are named after the trees planted along them (Gulmohar Marg,
// Silver Oak Marg, Tala Marg …, ref/landmarks.md §8), so a road whose name is a tree gets
// an avenue of that tree. Woods grow in groves (a dominant species per patch); gardens get
// the flowering trees; context parks and woods outside the wall thin out at their edges.
//
// No three.js here (the generator is in rng.js), so the 2D map and the placement worker
// (place-worker.js, started by main.js as soon as the data arrives) can run this cheaply.
import { mulberry32 } from './rng.js';

// The landmark buildings that keep a clear apron (= claimedIds() of world3d/landmarks.js: the Main
// Building, the JRD Tata Library, the J.N. Tata Auditorium). Fixed here rather than passed in, so
// the 3D world, the 2D map, the props and the worker all grow the very same forest (one changed
// tree reshuffles every tree after it).
export const APRON_IDS = ['w93585381', 'w37931109', 'w103539128'];

const CS = 2;                       // grid cell, metres
const B_BLD = 1, B_ROAD = 2, B_NO = 4, B_IN = 8, B_WOOD = 16, B_GARDEN = 32, B_GRASS = 64, B_PATH = 128;
const VEHICLE = new Set(['service', 'residential', 'track', 'unclassified', 'tertiary', 'secondary', 'primary', 'living_street', 'road']);

function hash2(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// smooth value noise, ~1 per `scale` metres
function vnoise(x, y, scale, seed) {
  x /= scale; y /= scale;
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed), c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
function inRing(r, x, y) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function inArea(a, x, y) {
  if (!inRing(a.ring, x, y)) return false;
  for (const h of a.holes || []) if (inRing(h, x, y)) return false;
  return true;
}
function edgeDist(a, x, y) {
  let d = 1e9;
  for (const r of [a.ring, ...(a.holes || [])]) for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l2));
    d = Math.min(d, Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t));
  }
  return d;
}
// the same "fades into the paper" ramp as the ground (ground.js), so trees fade with it
export const fadeAt = (x, y) => { const r = Math.hypot(x, y * 0.82); const t = Math.min(1, Math.max(0, (r - 1050) / 1500)); return t * t * (3 - 2 * t); };

class Grid {
  constructor(bbox, pad = 24, cs = CS) {
    this.cs = cs;
    this.x0 = bbox[0] - pad; this.y0 = bbox[1] - pad;
    this.w = Math.ceil((bbox[2] - bbox[0] + 2 * pad) / cs); this.h = Math.ceil((bbox[3] - bbox[1] + 2 * pad) / cs);
    this.bits = new Uint8Array(this.w * this.h);
    this.dist = new Uint8Array(this.w * this.h).fill(255);   // cells to the nearest building
  }
  at(x, y) {
    const i = Math.floor((x - this.x0) / this.cs), j = Math.floor((y - this.y0) / this.cs);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1;
    return j * this.w + i;
  }
  get(x, y) { const k = this.at(x, y); return k < 0 ? 0 : this.bits[k]; }
  bdist(x, y) { const k = this.at(x, y); return k < 0 ? 99 : this.dist[k] * this.cs; }
  fill(ring, holes, bit, clear = 0) {
    const rings = [ring, ...(holes || [])], cs = this.cs;
    let miny = 1e9, maxy = -1e9;
    for (const p of ring) { miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); }
    const j0 = Math.max(0, Math.floor((miny - this.y0) / cs)), j1 = Math.min(this.h - 1, Math.ceil((maxy - this.y0) / cs));
    const xs = [];
    for (let j = j0; j <= j1; j++) {
      const y = this.y0 + (j + 0.5) * cs; xs.length = 0;
      for (const r of rings) for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
        const ya = r[a][1], yb = r[b][1];
        if ((ya > y) !== (yb > y)) xs.push(r[a][0] + ((y - ya) / (yb - ya)) * (r[b][0] - r[a][0]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] - this.x0) / cs - 0.5)), i1 = Math.min(this.w - 1, Math.floor((xs[k + 1] - this.x0) / cs - 0.5));
        for (let i = i0; i <= i1; i++) { const c = j * this.w + i; this.bits[c] = (this.bits[c] | bit) & ~clear; }
      }
    }
  }
  line(pts, hw, bit) {
    const cs = this.cs;
    for (let s = 0; s + 1 < pts.length; s++) {
      const [ax, ay] = pts[s], [bx, by] = pts[s + 1];
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - hw - this.x0) / cs)), i1 = Math.min(this.w - 1, Math.floor((Math.max(ax, bx) + hw - this.x0) / cs));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - hw - this.y0) / cs)), j1 = Math.min(this.h - 1, Math.floor((Math.max(ay, by) + hw - this.y0) / cs));
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = this.x0 + (i + 0.5) * cs, py = this.y0 + (j + 0.5) * cs;
        let t = ((px - ax) * dx + (py - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = px - ax - dx * t, ey = py - ay - dy * t;
        if (ex * ex + ey * ey <= hw * hw) this.bits[j * this.w + i] |= bit;
      }
    }
  }
  buildDist(maxSteps = 9) {
    const { w, h, bits, dist } = this;
    let frontier = [];
    for (let k = 0; k < bits.length; k++) if (bits[k] & B_BLD) { dist[k] = 0; frontier.push(k); }
    for (let s = 1; s <= maxSteps && frontier.length; s++) {
      const next = [];
      for (const k of frontier) {
        const i = k % w, j = (k / w) | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ii = i + di, jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue;
          const c = jj * w + ii;
          if (dist[c] === 255) { dist[c] = s; next.push(c); }
        }
      }
      frontier = next;
    }
  }
}

class Hash {
  constructor(cell = 8) { this.cell = cell; this.map = new Map(); this.x = []; this.y = []; this.r = []; }
  key(i, j) { return (i + 4096) * 8192 + (j + 4096); }
  // true if a crown of radius r at (x, y) would sit closer than k·(r + r2) to another
  crowded(x, y, r, k) {
    const c = this.cell, reach = Math.ceil((k * (r + 13)) / c);
    const ci = Math.floor(x / c), cj = Math.floor(y / c);
    for (let j = cj - reach; j <= cj + reach; j++) for (let i = ci - reach; i <= ci + reach; i++) {
      const list = this.map.get(this.key(i, j)); if (!list) continue;
      for (const n of list) {
        const dx = this.x[n] - x, dy = this.y[n] - y, d = k * (r + this.r[n]);
        if (dx * dx + dy * dy < d * d) return true;
      }
    }
    return false;
  }
  add(x, y, r) {
    const n = this.x.length; this.x.push(x); this.y.push(y); this.r.push(r);
    const k = this.key(Math.floor(x / this.cell), Math.floor(y / this.cell));
    const l = this.map.get(k); if (l) l.push(n); else this.map.set(k, [n]);
  }
}

// --- species ------------------------------------------------------------------------
// model: unit geometry in geom.js; r: crown radius range (m); h: height factor range;
// leaf: palette.natureRefiner.leaf key; bloom: palette.natureRefiner.bloom key and the
// share of trees in flower; bark: palette.natureRefiner.bark key (per model, see nature.js).
export const SPECIES = {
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
  silveroak:  { model: 'silveroak',  r: [2.6, 3.4],  h: [0.9, 1.1],   leaf: 'silveroak', bloom: 'silveroak', inBloom: 0.15 },
  eucalyptus: { model: 'eucalyptus', r: [3.0, 3.8],  h: [0.95, 1.15], leaf: 'eucalyptus' },
  casuarina:  { model: 'casuarina',  r: [2.2, 2.8],  h: [0.9, 1.1],   leaf: 'casuarina' },
  badam:      { model: 'tiered',     r: [4.4, 5.8],  h: [0.9, 1.05],  leaf: 'badam', bloom: 'badam', inBloom: 0.4 },
  kadamba:    { model: 'tiered',     r: [5.0, 6.4],  h: [1.05, 1.25], leaf: 'kadamba', bloom: 'kadamba', inBloom: 0.15 },
  coconut:    { model: 'coconut',    r: [2.3, 2.9],  h: [0.95, 1.35], leaf: 'palm' },
  royal:      { model: 'royal',      r: [2.2, 2.6],  h: [1.0, 1.2],   leaf: 'palm' },
  tala:       { model: 'tala',       r: [2.4, 3.0],  h: [0.95, 1.2],  leaf: 'tala' },
};
// A flowering avenue the campus names after its tree (Gulmohar Marg, Javanica, Mandhara...) is
// mostly in flower: its own entry, the same tree with most of them out. Elsewhere only a few of
// each are, so the canopy reads green with the odd tree in colour, not confetti.
for (const k of ['gulmohar', 'javanica', 'bauhinia', 'kadamba', 'parkia']) SPECIES[k + 'Avenue'] = { ...SPECIES[k], inBloom: 0.8 };
// a road whose name is a tree is an avenue of that tree
const AVENUE_NAMES = [
  [/gulmohar/i, 'gulmohar'], [/javanica/i, 'javanica'], [/\btala\b/i, 'tala'], [/silver\s*oak/i, 'silveroak'],
  [/mahogany/i, 'mahogany'], [/badam/i, 'badam'], [/kadamba/i, 'kadamba'], [/arjuna/i, 'arjuna'], [/\bamra\b/i, 'mango'],
  [/nila?giri/i, 'eucalyptus'], [/casuarina/i, 'casuarina'], [/madhuka/i, 'madhuca'], [/mandh?ara/i, 'bauhinia'], [/parkia/i, 'parkia'],
];
const avenueOf = (name) => { if (!name) return null; for (const [re, sp] of AVENUE_NAMES) if (re.test(name)) return SPECIES[sp + 'Avenue'] ? sp + 'Avenue' : sp; return null; };

function pick(rand, table) {       // table: [[name, weight], ...]
  let t = 0; for (const e of table) t += e[1];
  let v = rand() * t;
  for (const e of table) { v -= e[1]; if (v <= 0) return e[0]; }
  return table[0][0];
}
const MIX_AVENUE = [['rain', 45], ['mahogany', 20], ['neem', 15], ['silveroak', 10], ['arjuna', 10]];
const MIX_OPEN = [['neem', 15], ['rain', 14], ['mahogany', 12], ['mango', 8], ['small', 8], ['copperpod', 3.5], ['gulmohar', 3], ['silveroak', 6], ['tabebuia', 2.5], ['jacaranda', 2.5], ['ashoka', 3], ['eucalyptus', 4], ['javanica', 1], ['bauhinia', 1]];
const MIX_WOOD = [['rain', 20], ['mahogany', 16], ['neem', 11], ['mango', 8], ['silveroak', 9], ['eucalyptus', 9], ['madhuca', 6], ['arjuna', 5], ['banyan', 3], ['copperpod', 3], ['gulmohar', 3], ['jacaranda', 2], ['kadamba', 2], ['ashoka', 1], ['tabebuia', 1]];
const MIX_GARDEN = [['small', 18], ['tabebuia', 5.5], ['jacaranda', 4.5], ['bauhinia', 4], ['neem', 8], ['copperpod', 3.5], ['ashoka', 4], ['javanica', 3], ['gulmohar', 3], ['coconut', 6], ['tabebuiaY', 2], ['rain', 4], ['mango', 4], ['royal', 2]];
// outside the wall: a quieter mix on only a few models (one far mesh each)
const MIX_CTX_WOOD = [['rain', 4], ['mahogany', 3], ['neem', 3], ['eucalyptus', 2], ['mango', 2], ['banyan', 1]];
const MIX_CTX_PARK = [['neem', 3], ['rain', 3], ['copperpod', 1.2], ['tabebuia', 1], ['arjuna', 1], ['coconut', 0.8]];

/**
 * → { trees: [{x, y, r, h, rot, sp, pri, tint, tint2, src, fade?}], shrubs: [{x, y, r, h, kind, tint}], stats }
 * pri = 1 for trees that survive the low-quality cut (mapped trees, avenues).
 * landmarkIds: leave it out (the aprons go round APRON_IDS, the same forest everywhere).
 */
export function placeNature(data, { seed = 20091909, landmarkIds = null } = {}) {
  if (!landmarkIds) landmarkIds = new Set(APRON_IDS);
  const rand = mulberry32(seed);
  const bbox = data.meta?.bbox || [-760, -950, 760, 950];
  const grid = new Grid(bbox);
  const areas = data.areas || [], roads = data.roads || [], buildings = data.buildings || [];

  // --- rasterise the campus ---------------------------------------------------------
  // outer rings may be separate parcels: fill with OR; a ring wound the other way is a hole
  for (const ring of data.boundary || []) grid.fill(ring, null, B_IN);
  for (const a of areas) {
    if (a.kind === 'wood' || a.kind === 'scrub') grid.fill(a.ring, a.holes, B_WOOD);
    else if (a.kind === 'garden' || a.kind === 'park') grid.fill(a.ring, a.holes, B_GARDEN);
    else if (a.kind === 'grass') grid.fill(a.ring, a.holes, B_GRASS);
  }
  for (const a of areas) {
    if (['pitch', 'water', 'fountain', 'parking', 'playground', 'construction'].includes(a.kind)) grid.fill(a.ring, a.holes, B_NO, B_WOOD | B_GARDEN | B_GRASS);
  }
  // The Main Building's forecourt is bare sand up to the J.N. Tata statue (ref/landmarks.md): keep it open.
  {
    const fc = areas.find(a => a.id === 'w1319188507'); if (fc) grid.fill(fc.ring, fc.holes, B_NO, B_WOOD | B_GARDEN | B_GRASS);
    const mb = buildings.find(b => b.id === 'w93585381'), st = (data.pois || []).find(p => /tata statue/i.test(p.name || ''));
    if (mb && st) grid.line([mb.centroid, st.at], 24, B_NO);
  }
  for (const a of data.context?.areas || []) if (a.kind === 'water' || a.kind === 'pitch') grid.fill(a.ring, a.holes, B_NO);
  // small basins can slip between cell centres, and nothing should root on a bank
  for (const a of [...areas, ...(data.context?.areas || [])]) if (a.kind === 'water' || a.kind === 'fountain') grid.line([...a.ring, a.ring[0]], 2.6, B_NO);
  for (const b of buildings) grid.fill(b.footprint, b.holes, B_BLD);
  // thin buildings can slip between cell centres: stamp their outlines too
  for (const b of buildings) grid.line([...b.footprint, b.footprint[0]], 1.0, B_BLD);
  for (const r of roads) {
    if (VEHICLE.has(r.kind)) grid.line(r.line, (r.width || 4.5) / 2 + 1.0, B_ROAD);
    else grid.line(r.line, (r.width || 2) / 2 + 0.4, B_PATH);
  }
  for (const r of data.context?.roads || []) grid.line(r.line, (r.width || 6) / 2 + 1.0, B_ROAD);
  grid.buildDist(9);
  // landmark buildings keep a clear apron so the hero models are never buried in canopy
  const apron = new Uint8Array(grid.bits.length);
  if (landmarkIds && landmarkIds.size) {
    const keepBits = grid.bits; grid.bits = apron;
    for (const b of buildings) if (landmarkIds.has(b.id)) grid.line([...b.footprint, b.footprint[0]], 11, 1);
    grid.bits = keepBits;
  }
  const inApron = (x, y) => { const k = grid.at(x, y); return k >= 0 && apron[k] === 1; };

  const hash = new Hash(8);
  const trees = [], shrubs = [];
  const stats = { osm: 0, avenue: 0, wood: 0, garden: 0, open: 0, palm: 0, context: 0, species: {} };
  const BLOCK = B_BLD | B_ROAD | B_NO | B_PATH;

  // alt: an avenue tree the low tier may leave out (every other tree of an unnamed avenue, and
  // of a named palm avenue: Tala Marg's palmyras read as a fence of posts from afar)
  function addTree(x, y, sp, { pri = 0, rScale = 1, src = 'open', alt = false } = {}) {
    const S = SPECIES[sp];
    const r = (S.r[0] + rand() * (S.r[1] - S.r[0])) * rScale;
    const h = S.h[0] + rand() * (S.h[1] - S.h[0]);
    trees.push({ x, y, r, h, rot: rand() * Math.PI * 2, sp, pri, alt, tint: rand(), tint2: rand(), src });
    hash.add(x, y, r);
    stats[src]++; stats.species[sp] = (stats.species[sp] || 0) + 1;
    return r;
  }
  // can a trunk stand here, with its crown mostly clear of walls?
  function free(x, y, rCrown, clearK = 0.55) {
    const b = grid.get(x, y);
    if (b & BLOCK) return false;
    if (rCrown > 2.6 && inApron(x, y)) return false;
    return grid.bdist(x, y) >= Math.min(16, rCrown * clearK + 1.5);
  }
  const midR = (sp) => (SPECIES[sp].r[0] + SPECIES[sp].r[1]) / 2;

  // --- 1. trees mapped in OSM: exactly where they are ---------------------------------
  for (const [x, y] of data.trees || []) {
    if (grid.get(x, y) & B_BLD) continue;
    const sp = pick(rand, [['rain', 4], ['mahogany', 2], ['neem', 2], ['gulmohar', 1.5], ['copperpod', 1], ['tabebuia', 1], ['mango', 1]]);
    addTree(x, y, sp, { pri: 1, rScale: 0.8, src: 'osm' });
  }

  // --- 2. avenues: a row on each side of the roads ------------------------------------
  // named roads first, so their species claims the verge before a neighbour's mix does
  const order = roads.map((r, i) => i).sort((a, b) => (avenueOf(roads[b].name) ? 1 : 0) - (avenueOf(roads[a].name) ? 1 : 0));
  for (const ri of order) {
    const road = roads[ri];
    const named = avenueOf(road.name);
    if (!named && !VEHICLE.has(road.kind)) continue;
    const pts = road.line; let len = 0;
    for (let i = 0; i + 1 < pts.length; i++) len += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (len < (named ? 12 : 28)) continue;
    const rr = mulberry32(seed ^ (ri * 7919 + 13));
    if (!named && rr() < 0.12) continue;                      // a few plain roads stay open
    const sp = named || pick(rr, MIX_AVENUE);                 // one species per avenue
    const sp2 = named ? sp : rr() < 0.35 ? pick(rr, MIX_AVENUE) : sp;   // sometimes the two sides differ
    const hw = (road.width || (VEHICLE.has(road.kind) ? 4.5 : 2)) / 2;
    for (const side of [-1, 1]) {
      const spc = side < 0 ? sp : sp2, R = midR(spc), palm = SPECIES[spc].model === 'tala' || SPECIES[spc].model === 'coconut';
      const step = palm ? 7.5 : Math.max(6.5, R * 1.42);
      let next = step * (0.3 + rr() * 0.5), run = 0, planted = 0;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const sl = Math.hypot(bx - ax, by - ay); if (sl < 1e-6) continue;
        const ux = (bx - ax) / sl, uy = (by - ay) / sl;
        while (next <= run + sl) {
          const t = next - run;
          const off = hw + 1.4 + (palm ? 1.2 : R * 0.42) + rr() * 1.1;
          const x = ax + ux * t - uy * off * side + (rr() - 0.5) * 1.0, y = ay + uy * t + ux * off * side + (rr() - 0.5) * 1.0;
          next += step * (0.88 + rr() * 0.3);
          if (!(grid.get(x, y) & B_IN)) continue;
          if (!free(x, y, R, 0.5)) continue;
          if (hash.crowded(x, y, R, palm ? 0.7 : 0.56)) continue;
          if (rr() < (named ? 0.03 : 0.08)) continue;         // a gap now and then
          addTree(x, y, spc, { pri: 1, rScale: 0.92, src: 'avenue', alt: (!named || palm) && planted++ % 2 === 1 });
        }
        run += sl;
      }
    }
  }

  // --- 3. palms and ashoka rows beside some buildings ---------------------------------
  buildings.forEach((b, bi) => {
    const rr = mulberry32(seed ^ (bi * 104729 + 7));
    const roll = rr();
    if (!['hall', 'residential', 'amenity', 'admin', 'academic'].includes(b.kind)) return;
    const kind = roll < 0.13 ? (rr() < 0.75 ? 'coconut' : 'royal') : roll < 0.2 && b.kind !== 'residential' ? 'ashoka' : null;
    if (!kind) return;
    const f = b.footprint; let best = -1, bl = 0;
    for (let i = 0; i < f.length; i++) { const q = f[(i + 1) % f.length]; const l = Math.hypot(q[0] - f[i][0], q[1] - f[i][1]); if (l > bl) { bl = l; best = i; } }
    if (bl < 18) return;
    const p = f[best], q = f[(best + 1) % f.length];
    const ux = (q[0] - p[0]) / bl, uy = (q[1] - p[1]) / bl;
    const sgn = ringArea(f) > 0 ? 1 : -1;                      // outward = right of a CCW edge
    const nx = uy * sgn, ny = -ux * sgn;
    const gap = kind === 'ashoka' ? 4.6 : 9, off = kind === 'ashoka' ? 3.4 : 4.2;
    const count = Math.min(kind === 'ashoka' ? 14 : 5, Math.floor(bl / gap));
    for (let k = 0; k < count; k++) {
      const t = ((k + 0.5) / count) * bl;
      const x = p[0] + ux * t + nx * off, y = p[1] + uy * t + ny * off;
      const g = grid.get(x, y);
      if (!(g & B_IN) || (g & (B_BLD | B_ROAD | B_NO | B_PATH)) || inApron(x, y)) continue;
      if (hash.crowded(x, y, 1.6, 0.6)) continue;
      addTree(x, y, kind, { pri: 1, src: 'palm' });
    }
  });

  // --- 4. woods, gardens, lawns, open land: jittered grids ------------------------------
  // one pass over the whole campus; the zone under each sample decides density and mix.
  // Woods grow in groves: each patch has a dominant species that most of its trees share.
  const groveOf = (x, y) => {
    const v = vnoise(x, y, 70, 23);
    const rr = mulberry32(Math.floor(v * 977) * 31 + 7);
    return pick(rr, MIX_WOOD);
  };
  const ZS = 5.2;                                             // finest sampling step
  const nx = Math.ceil((bbox[2] - bbox[0]) / ZS), ny = Math.ceil((bbox[3] - bbox[1]) / ZS);
  const cells = new Uint32Array(nx * ny);
  for (let i = 0; i < cells.length; i++) cells[i] = i;
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
  for (let o = 0; o < cells.length; o++) {
    const ci = cells[o] % nx, cj = (cells[o] / nx) | 0;
    const x = bbox[0] + (ci + 0.15 + rand() * 0.7) * ZS, y = bbox[1] + (cj + 0.15 + rand() * 0.7) * ZS;
    const g = grid.get(x, y);
    if (!(g & B_IN) || (g & BLOCK)) continue;
    const clump = vnoise(x, y, 85, 3) * 0.65 + vnoise(x, y, 31, 5) * 0.35;      // 0..1, glades and thickets
    let sp, keep, k, src, clearK = 0.55;
    if (g & B_WOOD) { sp = rand() < 0.55 ? groveOf(x, y) : pick(rand, MIX_WOOD); keep = 0.5 + 0.5 * clump; k = 0.5; src = 'wood'; clearK = 0.4; }
    else if (g & B_GARDEN) { sp = pick(rand, MIX_GARDEN); keep = 0.12 + 0.14 * clump; k = 0.85; src = 'garden'; }
    else if (g & B_GRASS) { sp = pick(rand, MIX_GARDEN); keep = 0.06; k = 0.9; src = 'garden'; }
    else { sp = rand() < 0.3 ? groveOf(x, y) : pick(rand, MIX_OPEN); keep = smooth(clump, 0.25, 0.65) * 0.5 + 0.04; k = 0.66; src = 'open'; }
    if (rand() > keep) continue;
    const R = midR(sp);
    if (!free(x, y, R, clearK)) continue;
    if (hash.crowded(x, y, R, k)) continue;
    addTree(x, y, sp, { src });
  }

  // --- 5. woods and parks around the campus (context): planted right up to their edges and
  //        a little past them, so a wood reads as trees, not as a green island with a clump
  // (the streets of the city have their own avenue trees, planted by ground.js)
  const ctxHash = new Hash(12);
  const ctxAreas = (data.context?.areas || []).filter((a) => ['wood', 'park', 'garden', 'scrub', 'grass'].includes(a.kind));
  const ctxBlock = (data.context?.areas || []).filter((a) => a.kind === 'water' || a.kind === 'pitch').map((a) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of a.ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    return { a, x0: x0 - 3, y0: y0 - 3, x1: x1 + 3, y1: y1 + 3 };
  });
  const inCtxBlock = (x, y) => ctxBlock.some((w) => x > w.x0 && x < w.x1 && y > w.y0 && y < w.y1 && inArea(w.a, x, y));
  // city streets near the parks, so edge trees stay off them
  const streets = new Grid([-2100, -2600, 2100, 2600], 0, 4);
  for (const r of data.context?.roads || []) if (!/^(footway|path|steps|cycleway|track|pedestrian|bridleway)$/.test(r.kind)) streets.line(r.line, (r.width || 6) / 2 + 2.5, B_ROAD);
  for (const a of ctxAreas) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of a.ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const SPILL = a.kind === 'wood' ? 9 : 6;
    x0 -= SPILL; y0 -= SPILL; x1 += SPILL; y1 += SPILL;
    const wood = a.kind === 'wood' || a.kind === 'scrub';
    const step = wood ? 8.5 : a.kind === 'grass' ? 16 : 12;
    const keep = wood ? 0.9 : a.kind === 'grass' ? 0.25 : a.kind === 'scrub' ? 0.6 : 0.55;
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
      const px = x + rand() * step, py = y + rand() * step;
      const f = fadeAt(px, py), rk = rand();
      if (f > 0.88 || rk > keep * (1 - f * 0.6)) continue;
      const inside = inArea(a, px, py);
      // even cover inside, crowns over the edge, and a few strays just outside it
      if (!inside) { const d = edgeDist(a, px, py); if (d > SPILL || rand() > 0.5 * (1 - d / SPILL)) continue; }
      const g = grid.get(px, py);
      if (g & (B_IN | B_BLD | B_ROAD | B_NO)) continue;
      if (streets.get(px, py) & B_ROAD) continue;
      if (inCtxBlock(px, py)) continue;
      const sp = pick(rand, wood ? MIX_CTX_WOOD : MIX_CTX_PARK);
      const S = SPECIES[sp];
      const r = (S.r[0] + rand() * (S.r[1] - S.r[0])) * (inside ? 1 : 0.8);
      if (ctxHash.crowded(px, py, r, 0.55)) continue;
      trees.push({ x: px, y: py, r, h: S.h[0] + rand() * (S.h[1] - S.h[0]), rot: rand() * 6.283, sp, pri: 0, tint: rand(), tint2: rand(), src: 'context', fade: f });
      ctxHash.add(px, py, r); stats.context++;
    }
  }

  // --- 6. shrubs: hedges round gardens and lawns, flower beds, loose bushes -----------
  const sBlock = B_BLD | B_ROAD | B_PATH | B_NO;
  areas.forEach((a, ai) => {
    if (!['garden', 'park', 'grass'].includes(a.kind)) return;
    const rr = mulberry32(seed ^ (ai * 31337 + 99));
    const area = Math.abs(ringArea(a.ring));
    const sgn = ringArea(a.ring) > 0 ? 1 : -1;
    // clipped hedge just inside the edge (most gardens, some lawns), with gaps
    if (area > 120 && rr() < (a.kind === 'grass' ? 0.6 : 0.85)) {
      const tint = rr();
      for (let i = 0; i < a.ring.length; i++) {
        const p = a.ring[i], q = a.ring[(i + 1) % a.ring.length];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 2) continue;
        const ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, nx2 = -uy * sgn, ny2 = ux * sgn;   // inward
        if (rr() < 0.18) continue;                               // an open side
        for (let t = 0.9; t < l - 0.5; t += 1.7) {
          if (Math.abs(t - l / 2) < 1.6 && l > 14) continue;      // a gate in the middle of long sides
          const x = p[0] + ux * t + nx2 * 1.0, y = p[1] + uy * t + ny2 * 1.0;
          if (grid.get(x, y) & sBlock) continue;
          shrubs.push({ x, y, r: 0.85 + rr() * 0.12, h: 0.95 + rr() * 0.15, kind: 'hedge', tint, pri: 1 });
        }
      }
    }
    // flower beds: little clumps of one colour
    if (a.kind !== 'grass') {
      const beds = Math.min(26, Math.max(2, Math.round(area / 260)));
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of a.ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      for (let b = 0, tries = 0; b < beds && tries < beds * 8; tries++) {
        const cx = x0 + rr() * (x1 - x0), cy = y0 + rr() * (y1 - y0);
        if (!inArea(a, cx, cy) || (grid.get(cx, cy) & sBlock)) continue;
        b++;
        const colour = Math.floor(rr() * 5), n = 5 + Math.floor(rr() * 7), ang = rr() * 6.283, long = 1.2 + rr() * 2.2;
        for (let k = 0; k < n; k++) {
          const u = (rr() - 0.5) * 2 * long, v = (rr() - 0.5) * 1.3;
          const x = cx + Math.cos(ang) * u - Math.sin(ang) * v, y = cy + Math.sin(ang) * u + Math.cos(ang) * v;
          if (!inArea(a, x, y) || (grid.get(x, y) & sBlock)) continue;
          shrubs.push({ x, y, r: 0.42 + rr() * 0.3, h: 0.7 + rr() * 0.5, kind: 'flower', tint: colour, pri: k < 4 ? 1 : 0 });
        }
      }
    }
  });
  // loose bushes in open land and under wood edges
  {
    const BS = 9;
    const bx = Math.ceil((bbox[2] - bbox[0]) / BS), by = Math.ceil((bbox[3] - bbox[1]) / BS);
    for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
      const x = bbox[0] + (i + rand()) * BS, y = bbox[1] + (j + rand()) * BS;
      const g = grid.get(x, y);
      if (!(g & B_IN) || (g & sBlock) || (g & B_GRASS)) { rand(); continue; }
      const keep = (g & B_WOOD) ? 0.1 : 0.3 * vnoise(x, y, 40, 11) + 0.04;
      if (rand() > keep) continue;
      const n = 1 + Math.floor(rand() * 2.4);
      for (let k = 0; k < n; k++) {
        const px = x + (rand() - 0.5) * 3.2, py = y + (rand() - 0.5) * 3.2;
        if (grid.get(px, py) & sBlock) continue;
        shrubs.push({ x: px, y: py, r: 0.8 + rand() * 1.1, h: 0.8 + rand() * 0.6, kind: 'bush', tint: rand(), pri: 0 });
      }
    }
  }
  // foundation planting: a few bushes hugging building walls
  buildings.forEach((b, bi) => {
    const rr = mulberry32(seed ^ (bi * 2654435 + 3));
    const f = b.footprint, sgn = ringArea(f) > 0 ? 1 : -1;
    for (let i = 0; i < f.length; i++) {
      const p = f[i], q = f[(i + 1) % f.length];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 9 || rr() < 0.7) continue;
      const ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, ox = uy * sgn, oy = -ux * sgn;
      for (let t = 2 + rr() * 3; t < l - 2; t += 2.6 + rr() * 5) {
        const x = p[0] + ux * t + ox * 1.7, y = p[1] + uy * t + oy * 1.7;
        const g = grid.get(x, y);
        if (!(g & B_IN) || (g & (B_ROAD | B_PATH | B_NO))) continue;
        // the wall cell itself is marked as building; just make sure we are outside the footprint
        if (inRing(f, x, y) || (grid.get(x + ox * 2.2, y + oy * 2.2) & B_BLD)) continue;
        const flower = rr() < 0.18;
        shrubs.push({ x, y, r: (flower ? 0.5 : 0.7) + rr() * 0.6, h: 0.8 + rr() * 0.5, kind: flower ? 'flower' : 'bush', tint: flower ? Math.floor(rr() * 5) : rr(), pri: 0 });
      }
    }
  });

  return { trees, shrubs, stats, grid };
}
