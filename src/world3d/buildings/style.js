// What each building looks like: its walls, windows and roof (owner: buildings). Shared by the
// 3D blocks and the 2D map, so both views agree. Plain JS (no three.js). Decided by rule from
// the data alone; a pack's style.json only adds what it knows better (PACKS.md, `buildings`).
//
// Every building is one of three types ("generations"), which set its facade and roof:
//   heritage    old and low: 1-2 storeys, plaster, stone or brick, a pitched tiled roof, tall
//               windows, verandas on the larger ones
//   midcentury  the plain block: 2-4 storeys, a flat roof behind a parapet or a coloured fascia,
//               window bands with sunshades
//   modern      tall or recent: flat roof, big glazing, pale walls
// plus 'site' (building=construction) and 'shelter' (building=roof).
//
// How a building gets its generation, in order:
//   1. The pack names it (style.json buildings.byId, each entry with its source in `why`).
//   2. OSM start_date: before 1940 heritage, before 1990 midcentury, later modern.
//   3. OSM roof:shape: flat -> midcentury (modern when tall), pitched -> heritage.
//   4. Tall: 19 m or more, or 6+ storeys, or 4+ storeys measured in OSM (not estimated) -> modern.
//   5. Small and low with a footprint a pitched roof fits (houses, quarters, clubs, small
//      offices; teaching and office blocks only when tiny) -> heritage, pitched roof. Not for
//      building=apartments / dormitory / hotel: flats and hostels are blocks (midcentury).
//   6. Everything else -> midcentury, flat terrace roof.
// Colours: the climate band (climate.js) sets the wall and roof sets (warm plaster and terracotta
// in the tropics, stucco and red tile round the Mediterranean, brick, stone and slate in the
// temperate and cold bands, sand and pale flat roofs in dry country); OSM building:colour,
// roof:colour, building:material and roof:material win where a building has them. Within a set
// each building picks from a seeded hash of its id, so colours are stable between runs and
// between the two views.

import { palette } from '../../palette.js';
import { pack } from '../../pack.js';
import { climateBand } from '../climate.js';
import { hashStr, rng, signedArea, cleanRing, fitObb, rectCover, toLocal } from './geom.js';

export const FLOOR = 3.3;
const FLAT_TAGS = new Set(['flat']);
const GABLE_TAGS = new Set(['gabled', 'skillion', 'saltbox', 'gambrel', 'round', 'half-hipped']);
const HIP_TAGS = new Set(['hipped', 'pyramidal', 'mansard', 'dome', 'onion', 'cone']);
const KINDS = new Set(['academic', 'residential', 'hall', 'amenity', 'admin', 'utility', 'other']);

// Facade styles (the shader draws the windows from these ids; see shader.js)
export const FACADE = { none: 0, house: 1, heritage: 2, band: 3, punched: 4, hostel: 5, glass: 6, flats: 7 };
export const MATERIAL = { plaster: 0, stone: 1, brick: 2, rough: 3 };
// Accent slots (shader uniform array uAcc): window frames, awnings, fascias, panels
export const ACCENT = { maroon: 0, green: 1, sage: 2, teal: 3, brick: 4, white: 5, steel: 6, ochre: 7 };

// ---------------------------------------------------------------- the pack's own decisions
// style.json buildings.byId: { [building id]: { gen, facade, material, wall, accent, fascia,
// panels, split, why } } (PACKS.md). Nothing for a pack that names no building.
const NONE = {};
const namedOf = (b) => pack.style?.buildings?.byId?.[b.id] || NONE;

// ---------------------------------------------------------------- small colour helpers (hex, sRGB)
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function mixHex(a, b, t) { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); }
const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];

// What the climate changes in the engine's building colours (palette.buildingsRefiner, the warm
// tropical set). brickShare: how many small houses are brick; blockBrick: how many plain blocks
// are; pitched.tiles: the roofs of pitched buildings (else palette.roofTile, by kind);
// pitchShare: how many of the small buildings a pitched roof fits get one.
const CLIMATE = {
  tropical: {},
  arid: {
    heritage: { walls: ['#f0dfc0', '#e8cfa8', '#f3e8d2', '#e4c9a0'], brick: '#cf9a76', brickShare: 0.1 },
    midcentury: { walls: ['#f1e2c4', '#ead4ac', '#e2d4b6', '#f4eddf', '#ecd3b5'], fascia: { sage: '#b7b98a', teal: '#7fb0ad', brick: '#c98263' } },
    modern: { walls: ['#f6f1e6', '#f1e3cc', '#f3ead9', '#ecdcc2'] },
    terrace: { warm: ['#eedfc4', '#e8d5b4', '#f1e8d6', '#e4ceac'] },
    pitched: { tiles: ['#d2906a', '#c98560', '#dba27c'] }, pitchShare: 0.3,
  },
  mediterranean: {
    heritage: { walls: ['#f6ecd8', '#f1dfc0', '#e6d6bd', '#f4e4c8'], brick: '#c9856a', brickShare: 0.3, frame: '#7d5a44', shutter: '#6f948a' },
    midcentury: { walls: ['#f3e8d2', '#ecdcbc', '#dfd3bc', '#f4efe4', '#efd8be'], brick: '#cf8f74', blockBrick: 0.3 },
    modern: { walls: ['#f6f2ea', '#f2e3d0', '#efe6d8', '#ead9c6'] },
    pitched: { tiles: ['#cf7a58', '#c56d4d', '#d88a66', '#bd6444'] },
  },
  temperate: {
    heritage: { walls: ['#e9dcc2', '#ddd0b8', '#cfc8ba', '#e3d2b0'], brick: '#bd7862', brickShare: 0.55, frame: '#f4efe4', shutter: '#5f7f74', plinth: '#a9a39a' },
    midcentury: { walls: ['#e6dac4', '#dccdb4', '#cfc9bc', '#ebe7de', '#e0cdb8'], brick: '#c48670', blockBrick: 0.4,
                  fascia: { sage: '#8fa58a', teal: '#6f98a0', brick: '#a8604f' } },
    modern: { walls: ['#f0eee8', '#e6e4dc', '#eee6da', '#dfe3e3'] },
    terrace: { warm: ['#dcd7cb', '#d2cdc0', '#e3ddd1', '#cdc6b8'], modern: ['#e2e1db', '#d6d6d1'] },
    pitched: { tiles: ['#808a94', '#8b9198', '#75828c', '#9a8176', '#a8705c'] },
  },
  cold: {
    heritage: { walls: ['#ead9b6', '#dfc49c', '#d6cdbb', '#e8dfca'], brick: '#b56a55', brickShare: 0.45, frame: '#f4efe4', shutter: '#58786e', plinth: '#a39d94' },
    midcentury: { walls: ['#e4d6ba', '#d8c9b0', '#cdc8bc', '#e9e6de', '#dcc3a4'], brick: '#bf7d68', blockBrick: 0.35,
                  fascia: { sage: '#869c84', teal: '#64909c', brick: '#a05848' } },
    modern: { walls: ['#eeece6', '#e2e2dc', '#ebe2d4', '#d9dfe2'] },
    terrace: { warm: ['#d8d4ca', '#cecabf', '#dfdad0', '#c8c2b6'], modern: ['#dfdfda', '#d2d3cf'] },
    pitched: { tiles: ['#6f7882', '#7c868c', '#8b5d52', '#5f7a70', '#666e78'] },
  },
};
// a deep merge into a copy (arrays and values replace)
const merged = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    const both = v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k]);
    out[k] = both ? merged(out[k], v) : v;
  }
  return out;
};

// The building colours in use: the engine palette, then the climate, then the pack's own
// (style.json buildings.palette). Made once per pack.
let refined = null, refinedFor = null;
function refiner() {
  const key = `${pack.id}|${pack.config?.climate || ''}`;
  if (refined && refinedFor === key) return refined;
  const R = palette.buildingsRefiner || {};
  const P = palette;
  const base = {
    heritage: { walls: [P.plaster || '#f2e3c6', '#e9dcc4', '#d9cfbd', '#efd9b4'], brick: '#c98a70', plinth: '#b3aa9b', frame: '#8c4b40', shutter: '#6f9e80', quoin: '#f6eedd', brickShare: 0.3, ...(R.heritage || {}) },
    midcentury: { walls: ['#f1e2bd', '#efe3b0', '#ddd4b6', '#eeeae0', '#f0dcc4'], sunshade: '#faf5ea', glass: P.window || '#7c97a8', brick: '#c98a70', blockBrick: 0, ...(R.midcentury || {}),
                  fascia: { sage: '#93ae79', teal: '#5d9e9a', brick: '#b8604f', white: '#f7f2e6', ...((R.midcentury || {}).fascia || {}) } },
    modern: { walls: ['#f5f0e7', '#f4dfcc', '#f1e7d8', '#efe4d2'], spandrel: '#e9e1d4', mullion: '#fbf8f1', glassTop: '#9fc3d3', glassBot: '#cfe4ea', frame: '#8ea3b3', ...(R.modern || {}) },
    terrace: { warm: ['#e6c3a3', '#e9d0b0', '#ead9bf', '#dfbfa4'], modern: ['#e7e2d8', '#ddd9d0'], coping: '#f8f1e2', aoShade: '#b49c88', ...(R.terrace || {}) },
    rooftop: { tankDark: '#646c75', tankLight: '#ece6da', tankBlue: '#7d9fbe', ac: '#dedbd2', solar: '#5f7ea3', solarFrame: '#dfe4e8', ohTank: '#ddd5c6', ...(R.rooftop || {}) },
    site: { concrete: '#ddd7cb', formwork: '#dcb27e', net: '#78a891', scaffold: '#b89270', cabin: '#8fb3cf', cabinRoof: '#f1eee6', crane: '#efc04f', craneDark: '#9b7a3a', rebar: '#9a6f5a', ...(R.site || {}) },
    pitched: { tiles: null }, pitchShare: 1,
  };
  refined = merged(merged(base, CLIMATE[climateBand()] || {}), pack.style?.buildings?.palette || {});
  refinedFor = key;
  return refined;
}
export const colours = refiner;

// ---------------------------------------------------------------- footprint analysis (cached)
const cache = new WeakMap();
export function analyse(b) {
  if (cache.has(b)) return cache.get(b);
  const ring = cleanRing(b.footprint || [], true);
  let a = null;
  if (ring) {
    const holes = (b.holes || []).map(h => cleanRing(h, false)).filter(Boolean);
    const area = signedArea(ring) - holes.reduce((s, h) => s + Math.abs(signedArea(h)), 0);
    const obb = fitObb(ring);
    const kind = KINDS.has(b.kind) ? b.kind : 'other';
    let levels = Math.max(1, Math.round(b.levels || (b.height || 7) / 3.5));
    let H = b.height || levels * FLOOR + 0.6;
    if (b.heightSource === 'default' || !b.heightSource) {
      const cap = area < 70 ? 1 : area < 220 ? 2 : area < 520 ? 3 : 99;
      if (levels > cap) { levels = cap; H = levels * FLOOR + 0.6; }
    }
    a = { ring, holes, area, obb, kind, levels, H, tag: (b.roof || '').toLowerCase(), bTag: b.tags?.building || null,
          oL: obb ? obb.s1 - obb.s0 : 0, oW: obb ? obb.t1 - obb.t0 : 0, wings: undefined };
  }
  cache.set(b, a);
  return a;
}

// Rectangles (in the footprint's OBB frame) that one pitched roof each can cover, or null.
// `split`: a wing wider than 16 m becomes parallel strips (an M roof) instead of failing.
function pitchWings(a, split) {
  if (!a || !a.obb || a.holes.length) return null;
  const { obb, ring, area } = a;
  const fill = area / ((obb.s1 - obb.s0) * (obb.t1 - obb.t0));
  let wings = fill > 0.88 ? [[obb.s0, obb.t0, obb.s1, obb.t1]] : rectCover(ring.map(p => toLocal(p, obb)));
  if (!wings) return null;
  wings = wings.filter(w => Math.min(w[2] - w[0], w[3] - w[1]) >= 3.2);
  const covered = wings.reduce((s, w) => s + (w[2] - w[0]) * (w[3] - w[1]), 0);
  if (!wings.length || covered < area * 0.8) return null;
  if (wings.some(w => Math.min(w[2] - w[0], w[3] - w[1]) > 19)) {
    if (!split) return null;
    const out = [];
    for (const w of wings) {
      const ws = w[2] - w[0], wt = w[3] - w[1];
      if (Math.min(ws, wt) <= 16) { out.push(w); continue; }
      const k = Math.ceil(Math.min(ws, wt) / 14);
      for (let i = 0; i < k; i++) {
        if (wt <= ws) out.push([w[0], w[1] + (wt * i) / k, w[2], w[1] + (wt * (i + 1)) / k]);
        else out.push([w[0] + (ws * i) / k, w[1], w[0] + (ws * (i + 1)) / k, w[3]]);
      }
    }
    wings = out;
  }
  return wings;
}

// flats and hostels are blocks with terraces, however small the footprint
const FLAT_KINDS = new Set(['apartments', 'dormitory', 'hotel']);

// the year a building went up, from OSM start_date ("1913", "1960-05", "~1975", "C19"...)
function yearOf(b) {
  const t = b.tags || {}, s = String(t.start_date || t['building:start_date'] || t.construction_date || '');
  const m = /(\d{4})/.exec(s); if (m) return +m[1];
  const c = /^C(\d{2})/i.exec(s); return c ? (+c[1] - 1) * 100 + 50 : null;
}

function generation(b, a) {
  const named = namedOf(b);
  if (a.bTag === 'construction') return { gen: 'site', why: 'building=construction' };
  if (a.bTag === 'roof') return { gen: 'shelter', why: 'building=roof' };
  if (named.gen) return { gen: named.gen, why: named.why || 'style.json buildings.byId' };
  const year = yearOf(b);
  if (year) return { gen: year < 1940 ? 'heritage' : year < 1990 ? 'midcentury' : 'modern', why: `OSM start_date ${year}` };
  if (FLAT_TAGS.has(a.tag)) return { gen: a.H >= 19 || a.levels >= 6 ? 'modern' : 'midcentury', why: 'OSM roof:shape=flat' };
  if (GABLE_TAGS.has(a.tag) || HIP_TAGS.has(a.tag)) return { gen: 'heritage', why: 'OSM roof:shape ' + a.tag };
  const measured = b.heightSource === 'osm-height' || b.heightSource === 'osm-levels' || b.heightSource === 'override';
  if (a.H >= 19 || a.levels >= 6) return { gen: 'modern', why: `tall (${Math.round(a.H)} m, ${a.levels} storeys)` };
  if (measured && a.levels >= 4 && a.area > 500) return { gen: 'modern', why: `${a.levels} storeys measured in OSM` };
  const inst = a.kind === 'academic' || a.kind === 'admin';
  const small = inst ? a.area < 300 && a.levels <= 2 : a.kind !== 'utility' && a.area < 1000 && a.levels <= (a.area < 450 ? 3 : 2);
  if (small && FLAT_KINDS.has(a.bTag)) return { gen: 'midcentury', why: `building=${a.bTag}: a block of flats or rooms` };
  if (small && !a.holes.length) {
    if (a.wings === undefined) a.wings = pitchWings(a, false);
    if (a.wings) {
      // dry country builds flat: only some of its small buildings keep a pitched roof
      const share = refiner().pitchShare;
      if (share < 1 && rng(hashStr(b.id || 'x') ^ 0x2f6e2b1)() >= share) return { gen: 'midcentury', why: 'small and low: a flat-roofed house of a dry climate' };
      return { gen: 'heritage', why: 'small and low, a pitched roof fits: tiled roof' };
    }
    return { gen: 'midcentury', why: 'small and low, but no pitched roof fits the footprint' };
  }
  return { gen: 'midcentury', why: 'default: a flat-roofed block' };
}

// ---------------------------------------------------------------- the look a building's own OSM tags give
const NAMED_COLOURS = {
  white: '#ffffff', black: '#3a3a3a', grey: '#9a9a9a', gray: '#9a9a9a', lightgrey: '#cfcfcf', lightgray: '#cfcfcf', darkgrey: '#6e6e6e', darkgray: '#6e6e6e', silver: '#c0c0c0',
  red: '#c0453a', maroon: '#8a3b34', brown: '#9a6a4a', tan: '#d2b48c', beige: '#eadfc8', cream: '#f4ead2', ivory: '#f6f1e0', yellow: '#ecd27a', orange: '#e0965a', pink: '#eab8b4',
  green: '#7fa57a', blue: '#7f9fc0', lightblue: '#b5cfe0', sandstone: '#dcc8a0', terracotta: '#c96f53', brick: '#b9705a',
};
// an OSM colour value ("#c0a080", "#fff", "beige", "light_grey") as #rrggbb, or null
function osmColour(v) {
  if (!v) return null;
  const s = String(v).trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) return '#' + [...s.slice(1)].map((c) => c + c).join('');
  return NAMED_COLOURS[s] || null;
}
// tagged colours are real paint: pulled towards the paper, so they sit in the painted world
const soften = (hex, t = 0.38) => mixHex(hex, palette.paper || '#f3ead8', t);
// roof:material -> 'tile' (the climate's tiles) or the colour it has from above
const ROOF_MATERIALS = {
  roof_tiles: 'tile', tile: 'tile', tiles: 'tile', clay: 'tile', slate: '#7f8a94', stone: '#a9a297', metal: '#9aa7b0', metal_sheet: '#9aa7b0', zinc: '#a3adb3', copper: '#8fb3a0',
  concrete: '#d9d4c8', gravel: '#d2cdc0', tar_paper: '#9a9a98', bitumen: '#9a9a98', asphalt: '#9a9a98', thatch: '#cdb47a', wood: '#b08a66', grass: '#a9c98a', glass: '#b5d3de', eternit: '#b9b9b4',
};
const WALL_MATERIALS = {
  brick: 'brick', bricks: 'brick', stone: 'stone', sandstone: 'stone', limestone: 'stone', granite: 'stone', masonry: 'stone', marble: 'stone',
  plaster: 'plaster', stucco: 'plaster', concrete: 'plaster', cement_block: 'plaster', render: 'plaster', glass: 'glass', mirror: 'glass',
  wood: 'wood', timber_framing: 'wood', metal: 'metal', steel: 'metal',
};
/** { wall, roofColour, material, glass } from building:colour, building:material, roof:colour, roof:material (each may be missing), or null */
function taggedLook(b, C) {
  const t = b.tags; if (!t) return null;
  const out = {};
  const wall = osmColour(t['building:colour'] || t['building:facade:colour'] || t['building:color']);
  const mat = WALL_MATERIALS[String(t['building:material'] || t['building:facade:material'] || t['building:cladding'] || '').toLowerCase()];
  if (mat === 'brick') { out.material = 'brick'; out.wall = C.heritage.brick; }
  else if (mat === 'stone') out.material = 'stone';
  else if (mat === 'plaster') out.material = 'plaster';
  else if (mat === 'glass') out.glass = true;
  else if (mat === 'wood') { out.material = 'plaster'; out.wall = '#d9bd98'; }
  else if (mat === 'metal') { out.material = 'plaster'; out.wall = '#d9dde0'; }
  if (wall) out.wall = soften(wall);
  const roof = osmColour(t['roof:colour'] || t['roof:color']);
  const rm = ROOF_MATERIALS[String(t['roof:material'] || '').toLowerCase()];
  if (roof) out.roofColour = soften(roof, 0.3);
  else if (rm && rm !== 'tile') out.roofColour = rm;              // tiles: the set's own colours
  return Object.keys(out).length ? out : null;
}

// ---------------------------------------------------------------- the public decision
const styleCache = new WeakMap();
/**
 * styleOf(b) -> { gen, roof, facade, material, wall, roofColour, accent, fascia, why }
 *   gen        'heritage' | 'midcentury' | 'modern' | 'site' | 'shelter'
 *   roof       'tile' | 'flat' | 'site' | 'shelter'   (same as roofTypeOf(b))
 *   facade     'house' | 'heritage' | 'band' | 'punched' | 'hostel' | 'glass' | 'flats' | 'none'
 *   material   'plaster' | 'stone' | 'brick' | 'rough'
 *   wall       wall colour (hex)
 *   roofColour what the roof looks like from above (hex): tiles, terrace, earth
 *   roofOwn    true when roofColour is the building's own (an OSM tag, the pack's word), so the
 *              3D roof keeps it instead of leaning towards the tile set
 *   accent     frames / awnings / panels colour (hex)
 *   fascia     coloured roof-edge band of a flat roof (hex) or null
 *   why        one line: where the decision came from
 */
export function styleOf(b) {
  if (styleCache.has(b)) return styleCache.get(b);
  const a = analyse(b);
  const C = refiner(), P = palette;
  const r = rng(hashStr(b.id || 'x') ^ 0x5bd1e995);
  const r2 = rng(hashStr(b.id || 'x') ^ 0x1b873593);   // the climate's own dice, apart from r's fixed order
  const named = namedOf(b);
  let s;
  if (!a) {
    s = { gen: 'midcentury', roof: 'flat', facade: 'none', material: 'plaster', wall: P.plaster || '#f4e7cf', roofColour: C.terrace.warm[0], accent: C.midcentury.fascia.white, fascia: null, why: 'no footprint' };
  } else {
    const g = generation(b, a);
    const kindRoof = (P.roof && (P.roof[a.kind] || P.roof.other)) || '#c96f53';
    const tiles = P.roofTile && P.roofTile.length ? P.roofTile : [kindRoof];
    const own = C.pitched.tiles && C.pitched.tiles.length ? C.pitched.tiles : null;      // the climate's (or the pack's) roofs
    // a pitched roof's colour: the climate's tiles, else the palette's by kind (r() is always drawn once)
    const tileColour = () => { const v = r(); return own ? pick(own, v) : mixHex(kindRoof, pick(tiles, v), 0.5); };
    const pitchTag = GABLE_TAGS.has(a.tag) || HIP_TAGS.has(a.tag);
    s = { gen: g.gen, why: g.why, roof: 'flat', facade: 'band', material: 'plaster', wall: '', roofColour: '', accent: '', fascia: null };
    if (g.gen === 'site') {
      Object.assign(s, { roof: 'site', facade: 'none', wall: C.site.concrete, roofColour: (P.lookRefiner && P.lookRefiner.siteEarth) || P.siteEarth || '#cdb98f', accent: C.site.net });
    } else if (g.gen === 'shelter') {
      Object.assign(s, { roof: 'shelter', facade: 'none', wall: P.plaster || '#f4e7cf', roofColour: mixHex(C.terrace.warm[2], P.trim || '#fbf3e2', 0.4), accent: C.midcentury.fascia.white });
    } else if (g.gen === 'heritage') {
      const wings = FLAT_TAGS.has(a.tag) ? (a.wings = null) : a.wings !== undefined ? a.wings : (a.wings = pitchWings(a, !!named.split));
      const inst = a.kind === 'academic' || a.kind === 'admin' || a.kind === 'hall' || (a.kind === 'amenity' && a.area >= 250);
      s.facade = named.facade || (inst ? 'heritage' : 'house');
      const brickOK = s.facade === 'house' && (a.kind === 'residential' || a.kind === 'other') && a.area < 400;
      s.material = named.material || (brickOK && r() < C.heritage.brickShare ? 'brick' : s.facade === 'heritage' && r() < 0.5 ? 'stone' : 'plaster');
      s.wall = s.material === 'brick' ? C.heritage.brick : s.material === 'stone' ? C.heritage.walls[2] : pick(C.heritage.walls, r());
      s.roof = wings ? 'tile' : 'flat';
      s.roofColour = wings ? tileColour() : pick(C.terrace.warm, r());
      s.accent = s.facade === 'heritage' ? C.heritage.frame : (r() < 0.6 ? C.heritage.shutter : C.heritage.frame);
    } else if (g.gen === 'modern') {
      s.facade = named.facade || (a.kind === 'residential' ? 'flats' : 'glass');
      s.wall = Number.isInteger(named.wall) ? C.modern.walls[named.wall] : pick(C.modern.walls, r());
      s.roofColour = pick(C.terrace.modern, r());
      s.accent = C.modern.frame;
    } else {
      const res = a.kind === 'residential';
      s.facade = named.facade || (res ? 'hostel' : r() < 0.22 ? 'punched' : 'band');
      s.material = named.material || (s.facade === 'punched' ? (r() < 0.6 ? 'stone' : 'plaster') : !res && r() < 0.22 ? 'stone' : 'plaster');
      const walls = C.midcentury.walls;
      s.wall = s.material === 'stone' ? walls[2] : pick([walls[0], walls[1], walls[3], walls[4], walls[0]], r());
      const fk = ['sage', 'teal', 'brick', 'white', 'sage', 'brick', 'teal', 'white', 'white'];
      let fascia = named.fascia || pick(fk, r());
      if (res && !named.fascia) fascia = r() < 0.6 ? 'white' : fascia;
      s.fasciaKey = fascia;
      s.fascia = C.midcentury.fascia[fascia] || C.midcentury.fascia.white;
      s.accent = s.facade === 'punched' ? (fascia === 'white' ? C.midcentury.fascia.teal : s.fascia) : s.fascia;
      s.roofColour = pick(C.terrace.warm, r());
      if (Number.isInteger(named.wall)) s.wall = walls[named.wall];
      if (named.panels) s.panels = true;
      // brick country: some of its plain blocks are brick too
      if (!named.material && s.material === 'plaster' && r2() < C.midcentury.blockBrick) { s.material = 'brick'; s.wall = C.midcentury.brick; }
    }
    if (s.gen === 'heritage' || s.gen === 'midcentury' || s.gen === 'modern') {
      // a pitched roof the data asks for on a block that would have had a terrace
      if (s.roof === 'flat' && pitchTag && s.gen !== 'heritage') {
        if (a.wings === undefined) a.wings = pitchWings(a, true);
        if (a.wings) { s.roof = 'tile'; s.roofColour = own ? pick(own, r2()) : mixHex(kindRoof, pick(tiles, r2()), 0.5); s.fascia = null; }
      }
      // the building's own tags, then the pack's word, win over the sets
      const t = taggedLook(b, C);
      if (t) {
        if (t.material) { s.material = t.material; if (t.material === 'stone' && !t.wall) s.wall = (s.gen === 'heritage' ? C.heritage.walls : C.midcentury.walls)[2]; }
        if (t.glass && !named.facade) s.facade = 'glass';
        if (t.wall) s.wall = t.wall;
        if (t.roofColour) { s.roofColour = t.roofColour; s.roofOwn = true; }
      }
      if (typeof named.wall === 'string') s.wall = named.wall;
      if (named.accent) { s.accent = named.accent; if (s.gen === 'midcentury') s.fascia = named.accent; }
      if (named.roofColour) { s.roofColour = named.roofColour; s.roofOwn = true; }
    }
  }
  styleCache.set(b, s);
  return s;
}

// The roof decision on its own: 'tile' (pitched, tiled), 'flat' (terrace), 'site'
// (building=construction) or 'shelter' (building=roof). Kept for the 2D map.
export function roofTypeOf(b) { return styleOf(b).roof; }

// Internal: geometry decisions the 3D builder needs on top of styleOf.
export function wingsOf(b) {
  const a = analyse(b), s = styleOf(b);
  if (!a || s.roof !== 'tile') return null;
  if (a.wings === undefined) a.wings = pitchWings(a, !!namedOf(b).split);
  return a.wings;
}
export const roofTags = { FLAT_TAGS, GABLE_TAGS, HIP_TAGS };
