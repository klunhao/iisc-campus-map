// Which IISc building generation each footprint belongs to, and what that means for its walls,
// windows and roof (owner: buildings). Shared by the 3D blocks and the 2D map, so both views
// agree. Plain JS (no three.js).
//
// The three generations (ref/landmarks.md §8):
//   heritage    1910s-50s: 1-2 storeys, granite or cream lime plaster (brick on old quarters),
//               red Mangalore-tile hipped roofs, verandas, tall windows
//   midcentury  1960s-80s: 2-4 storeys, flat roofs, cream / pale yellow / buff stone / white
//               plaster, coloured fascias (sage, teal, brick red), window bands with sunshades
//   modern      2010s on: 4-13 storeys, off-white / pale peach, flat roofs, big glazing
// plus 'site' (building=construction) and 'shelter' (building=roof).
//
// How a building gets its generation, in order:
//   1. NAMED below: a photo or a ref note says so (each entry gives its source).
//   2. Tall: 19 m or more, or 6+ storeys, or 4+ storeys measured in OSM (not estimated) -> modern.
//   3. Small and low with a footprint a pitched roof fits (houses, quarters, clubs, small
//      offices; academic and admin blocks only when tiny) -> heritage, tiled roof. Not for
//      building=apartments / dormitory / hotel: flats and hostels are RCC blocks (midcentury).
//   4. Everything else -> midcentury, flat terrace roof.
// Colours within a generation are picked per building from a seeded hash of its id, so they
// are stable between runs and between the two views.

import { palette } from '../../palette.js';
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

// ---------------------------------------------------------------- named decisions (with evidence)
const NAMED = {
  // landmarks (drawn by landmarks.js; listed so styleOf answers the same for the 2D map)
  w93585381: { gen: 'heritage', facade: 'heritage', material: 'stone', why: 'Main Building: 1913 granite, red-tiled roof (ref/landmarks.md §1)' },
  w37931109: { gen: 'midcentury', fascia: 'sage', wall: '#efe9b4', why: 'JRD Tata Library: 1960s, pale yellow, sage fascia (ref/landmarks.md §3)' },
  w103539128: { gen: 'midcentury', fascia: 'white', wallKey: 'auditorium', material: 'stone', why: 'JN Tata Auditorium: white slab roof, pinkish-brown stone (ref/landmarks.md §4)' },
  // photo-backed colour schemes (ref/landmarks.md §7)
  r8727295: { gen: 'midcentury', facade: 'punched', material: 'stone', scheme: 'electrical', fascia: 'teal', why: 'Electrical Engineering photo: buff stone blocks, teal canopy, cornice band and frames' },
  r9722962: { gen: 'midcentury', facade: 'punched', material: 'rough', scheme: 'electronic', fascia: 'brick', panels: true, why: 'Electronic Systems Engineering photo: white rough plaster, brick-red panels and frame' },
  w346811798: { gen: 'midcentury', facade: 'band', material: 'stone', wallKey: 'white', fascia: 'white', why: 'Signal Processing photo: white plaster, granite-block piers, sunshades' },
  // new since the 2019 map (ref/maps.md, "Where the campus has changed") or photographed new
  w1263542131: { gen: 'modern', why: 'IDR Building: new, 30 m (ref/maps.md)' },
  r9675593: { gen: 'modern', why: 'Chemical Sciences Building: under construction in 2019 (ref/maps.md)' },
  w1034859476: { gen: 'modern', why: 'Centre for Brain Research: new, 6 storeys (ref/maps.md)' },
  w1286609386: { gen: 'modern', why: 'Aryabhatta Hostel: new, 12 storeys (ref/maps.md)' },
  w1391861757: { gen: 'modern', why: 'Aryabhatta Hostel tower (ref/maps.md)' },
  w1293934460: { gen: 'modern', why: 'Postdoc Block: new, 8 storeys (ref/maps.md)' },
  w1293934461: { gen: 'modern', why: 'Postdoc Block: new, 8 storeys (ref/maps.md)' },
  w1037791889: { gen: 'modern', why: 'BPCL Hostel: new hostel on old quarters land (ref/maps.md)' },
  r17743523: { gen: 'modern', why: 'Jindal Hostel: new hostel on old quarters land (ref/maps.md)' },
  r17743522: { gen: 'modern', why: 'C Block: new hostel on old quarters land (ref/maps.md)' },
  w358378471: { gen: 'modern', wallKey: 'cream', why: 'Aerospace Engineering: photo of the new cream atrium building' },
  w346807867: { gen: 'modern', why: 'Centenary Visitors House: built for the 2009 centenary (its name)' },
  // bungalows on the 2019 map index: colonial-type houses with tiled roofs
  w696136972: { gen: 'heritage', facade: 'house', split: true, why: "Director's Bungalow (2019 map no. 164)" },
  w346811775: { gen: 'heritage', facade: 'house', split: true, why: "JNC President's House: bungalow" },
  w346811784: { gen: 'heritage', facade: 'house', why: 'JNC Guest House: cottage' },
};

// ---------------------------------------------------------------- small colour helpers (hex, sRGB)
const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function mixHex(a, b, t) { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); }
const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];

function refiner() {
  const R = palette.buildingsRefiner || {};
  const P = palette;
  return {
    heritage: { walls: [P.plaster || '#f2e3c6', '#e9dcc4', '#d9cfbd', '#efd9b4'], brick: '#c98a70', plinth: '#b3aa9b', frame: '#8c4b40', shutter: '#6f9e80', quoin: '#f6eedd', ...(R.heritage || {}) },
    midcentury: { walls: ['#f1e2bd', '#efe3b0', '#ddd4b6', '#eeeae0', '#f0dcc4'], sunshade: '#faf5ea', glass: P.window || '#7c97a8', ...(R.midcentury || {}),
                  fascia: { sage: '#93ae79', teal: '#5d9e9a', brick: '#b8604f', white: '#f7f2e6', ...((R.midcentury || {}).fascia || {}) } },
    modern: { walls: ['#f5f0e7', '#f4dfcc', '#f1e7d8', '#efe4d2'], spandrel: '#e9e1d4', mullion: '#fbf8f1', glassTop: '#9fc3d3', glassBot: '#cfe4ea', frame: '#8ea3b3', ...(R.modern || {}) },
    terrace: { warm: ['#e6c3a3', '#e9d0b0', '#ead9bf', '#dfbfa4'], modern: ['#e7e2d8', '#ddd9d0'], coping: '#f8f1e2', aoShade: '#b49c88', ...(R.terrace || {}) },
    rooftop: { tankDark: '#646c75', tankLight: '#ece6da', tankBlue: '#7d9fbe', ac: '#dedbd2', solar: '#5f7ea3', solarFrame: '#dfe4e8', ohTank: '#ddd5c6', ...(R.rooftop || {}) },
    electrical: { wall: '#dcd5b8', accent: '#4f9696', ...(R.electrical || {}) },
    electronic: { wall: '#efece5', accent: '#ad4f43', ...(R.electronic || {}) },
    site: { concrete: '#ddd7cb', formwork: '#dcb27e', net: '#78a891', scaffold: '#b89270', cabin: '#8fb3cf', cabinRoof: '#f1eee6', crane: '#efc04f', craneDark: '#9b7a3a', rebar: '#9a6f5a', ...(R.site || {}) },
  };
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

// flats and hostels are RCC blocks with terraces, however small the footprint
const FLAT_KINDS = new Set(['apartments', 'dormitory', 'hotel']);

function generation(b, a) {
  const named = NAMED[b.id];
  if (a.bTag === 'construction') return { gen: 'site', why: 'building=construction' };
  if (a.bTag === 'roof') return { gen: 'shelter', why: 'building=roof' };
  if (named) return { gen: named.gen, why: named.why };
  if (FLAT_TAGS.has(a.tag)) return { gen: a.H >= 19 || a.levels >= 6 ? 'modern' : 'midcentury', why: 'OSM roof:shape=flat' };
  if (GABLE_TAGS.has(a.tag) || HIP_TAGS.has(a.tag)) return { gen: 'heritage', why: 'OSM roof:shape ' + a.tag };
  const measured = b.heightSource === 'osm-height' || b.heightSource === 'osm-levels' || b.heightSource === 'override';
  if (a.H >= 19 || a.levels >= 6) return { gen: 'modern', why: `tall (${Math.round(a.H)} m, ${a.levels} storeys)` };
  if (measured && a.levels >= 4 && a.area > 500) return { gen: 'modern', why: `${a.levels} storeys measured in OSM` };
  const inst = a.kind === 'academic' || a.kind === 'admin';
  const small = inst ? a.area < 300 && a.levels <= 2 : a.kind !== 'utility' && a.area < 1000 && a.levels <= (a.area < 450 ? 3 : 2);
  if (small && FLAT_KINDS.has(a.bTag)) return { gen: 'midcentury', why: `building=${a.bTag}: an RCC block of flats or rooms` };
  if (small && !a.holes.length) {
    if (a.wings === undefined) a.wings = pitchWings(a, false);
    if (a.wings) return { gen: 'heritage', why: 'small and low, a pitched roof fits: tiled roof' };
    return { gen: 'midcentury', why: 'small and low, but no pitched roof fits the footprint' };
  }
  return { gen: 'midcentury', why: 'default: 1960s-80s flat-roofed block' };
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
 *   accent     frames / awnings / panels colour (hex)
 *   fascia     coloured roof-edge band of a flat roof (hex) or null
 *   why        one line: where the decision came from
 */
export function styleOf(b) {
  if (styleCache.has(b)) return styleCache.get(b);
  const a = analyse(b);
  const C = refiner(), P = palette;
  const r = rng(hashStr(b.id || 'x') ^ 0x5bd1e995);
  const named = NAMED[b.id] || {};
  let s;
  if (!a) {
    s = { gen: 'midcentury', roof: 'flat', facade: 'none', material: 'plaster', wall: P.plaster || '#f4e7cf', roofColour: C.terrace.warm[0], accent: C.midcentury.fascia.white, fascia: null, why: 'no footprint' };
  } else {
    const g = generation(b, a);
    const kindRoof = (P.roof && (P.roof[a.kind] || P.roof.other)) || '#c96f53';
    const tiles = P.roofTile && P.roofTile.length ? P.roofTile : [kindRoof];
    s = { gen: g.gen, why: g.why, roof: 'flat', facade: 'band', material: 'plaster', wall: '', roofColour: '', accent: '', fascia: null };
    if (g.gen === 'site') {
      Object.assign(s, { roof: 'site', facade: 'none', wall: C.site.concrete, roofColour: (P.lookRefiner && P.lookRefiner.siteEarth) || P.siteEarth || '#cdb98f', accent: C.site.net });
    } else if (g.gen === 'shelter') {
      Object.assign(s, { roof: 'shelter', facade: 'none', wall: P.plaster || '#f4e7cf', roofColour: mixHex(C.terrace.warm[2], P.trim || '#fbf3e2', 0.4), accent: C.midcentury.fascia.white });
    } else if (g.gen === 'heritage') {
      const wings = a.wings !== undefined ? a.wings : (a.wings = pitchWings(a, !!named.split));
      const inst = a.kind === 'academic' || a.kind === 'admin' || a.kind === 'hall' || (a.kind === 'amenity' && a.area >= 250);
      s.facade = named.facade || (inst ? 'heritage' : 'house');
      const brickOK = s.facade === 'house' && (a.kind === 'residential' || a.kind === 'other') && a.area < 400;
      s.material = named.material || (brickOK && r() < 0.3 ? 'brick' : s.facade === 'heritage' && r() < 0.5 ? 'stone' : 'plaster');
      s.wall = s.material === 'brick' ? C.heritage.brick : s.material === 'stone' ? C.heritage.walls[2] : pick(C.heritage.walls, r());
      s.roof = wings ? 'tile' : 'flat';
      s.roofColour = wings ? mixHex(kindRoof, pick(tiles, r()), 0.5) : pick(C.terrace.warm, r());
      s.accent = s.facade === 'heritage' ? C.heritage.frame : (r() < 0.6 ? C.heritage.shutter : C.heritage.frame);
    } else if (g.gen === 'modern') {
      s.facade = named.facade || (a.kind === 'residential' ? 'flats' : 'glass');
      s.wall = named.wallKey === 'cream' ? C.modern.walls[2] : pick(C.modern.walls, r());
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
      if (named.scheme && C[named.scheme]) { s.wall = C[named.scheme].wall; s.accent = s.fascia = C[named.scheme].accent; }
      if (named.wall) s.wall = named.wall;
      if (named.wallKey === 'auditorium') s.wall = (P.landmark && P.landmark.auditoriumWall) || '#c2a093';
      if (named.wallKey === 'white') s.wall = walls[3];
      if (named.panels) s.panels = true;
    }
  }
  styleCache.set(b, s);
  return s;
}

// The roof decision on its own: 'tile' (pitched Mangalore tile), 'flat' (terrace), 'site'
// (building=construction) or 'shelter' (building=roof). Kept for the 2D map.
export function roofTypeOf(b) { return styleOf(b).roof; }

// Internal: geometry decisions the 3D builder needs on top of styleOf.
export function wingsOf(b) {
  const a = analyse(b), s = styleOf(b);
  if (!a || s.roof !== 'tile') return null;
  if (a.wings === undefined) a.wings = pitchWings(a, !!(NAMED[b.id] && NAMED[b.id].split));
  return a.wings;
}
export const roofTags = { FLAT_TAGS, GABLE_TAGS, HIP_TAGS };
