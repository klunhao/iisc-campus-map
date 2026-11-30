// JRD Tata Memorial Library (OSM w37931109): 1960s modernist, 3 storeys, flat roof under a
// deep sage-green fascia (owner: landmarks). Modelled from ref/photos/commons-Library_building_
// at_IISC_Bangalore.jpg, -IISc_library.jpg, -Jrdtml2.jpg and ref/landmarks.md §3.
//
// Pale yellow walls cut into bays by cream fins, with grey concrete jali (lattice) screens and a
// strip of clerestory glass on every floor. The entrance face (east, where the footpath from the
// east road meets the building, at the vertex OSM puts in that wall) has a full-height panel of
// random-rubble grey stone with small cream-framed square windows in a staggered grid, and in its
// middle a projecting glass bay three bays wide over a flat canopy on slim columns with the sign
// "J R D TATA MEMORIAL LIBRARY". The OSM garden inside the outline (w700172523, with the footpath
// running into it) is drawn as an open inner court: an inference, see ref/landmarks.md.
//
// Local frame: origin = world (15, -523), rotated -2.56 deg (u east, v north). Footprint:
//   main block u -29.1..28.3, v -30.2..28.7; NE block u 15.4..28.3, v 28.7..44.5; court u -16..14.5, v -18.7..1.2
import { PAT, offsetRing } from '../../../src/world3d/landmarks/kit.js';

export const LIBRARY = { id: 'w37931109', origin: [15, -523], deg: -2.56 };

const FH = 3.75, TOP = FH * 3, FASCIA = 0.9;   // three storeys, 11.25 m, then the fascia to 12.15
const COURT_AREA = 'w700172523';
const EAST_U = 28.3;                     // the east wall
const ENTRY_V = -3.47;                   // OSM vertex in the east wall, where the footpath arrives
const STONE = [ENTRY_V - 11, ENTRY_V + 11];   // the rubble panel (plan v): 22 m, about 2.6 x the glass bay (photo)
const BAY_HALF = 4.2;                    // the glass bay: three 2.8 m bays

// Pale yellow wall with fins and jali screens between a..b on the wall plane v = 0.
function finFacade(k, C, a, b) {
  const n = Math.max(1, Math.round((b - a) / 3.2)), p = (b - a) / n;
  for (let i = 0; i <= n; i++) k.box(a + i * p - 0.17, a + i * p + 0.17, 0, 0.5, 0.45, TOP, C.fin);
  for (let f = 0; f < 3; f++) {
    const h = f * FH;
    k.box(a, b, 0, 0.34, h + FH - 0.32, h + FH, C.fin);                          // floor slab edge
    k.box(a, b, 0, 0.09, h + 2.6, h + 3.2, C.glass);                             // clerestory strip, behind the fins
    for (let i = 0; i < n; i++) {
      const u0 = a + i * p + 0.3, u1 = a + (i + 1) * p - 0.3, um = (u0 + u1) / 2;
      if (!k.lod) { k.box(u0, u1, 0, 0.14, h + 0.75, h + 2.35, C.jaali); continue; }
      k.box(u0, um - 0.06, 0, 0.14, h + 0.75, h + 2.35, C.jaali);                 // two jali screens per bay
      k.box(um + 0.06, u1, 0, 0.14, h + 0.75, h + 2.35, C.jaali);
    }
  }
}

// The east (entrance) face, drawn in a frame on the east wall: local u runs south (u = -v plan).
function entrance(k, C) {
  const e = -ENTRY_V, s0 = -STONE[1], s1 = -STONE[0];        // in this frame: centre and stone panel extent
  k.box(s0, s1, 0, 0.5, 0, TOP, C.rubble);                     // the rubble panel, a little proud of the wings
  k.box(s0 - 0.1, s1 + 0.1, 0, 0.62, 0, 0.45, C.plinth);
  // small square windows in thick cream frames, a staggered grid of four columns each side
  for (const side of [-1, 1]) for (let c = 0; c < 4; c++) [2.0, 4.3, 6.6, 8.9].forEach((h, r) => {
    const u = e + side * (BAY_HALF + 1.0 + c * 1.45 + (r % 2) * 0.7);
    if (u < s0 + 0.7 || u > s1 - 0.7) return;
    k.box(u - 0.45, u + 0.45, 0.5, 0.64, h, h + 0.9, C.fin);
    k.box(u - 0.24, u + 0.24, 0.5, 0.68, h + 0.21, h + 0.69, C.glassDark);
  });
  // the glass bay: cream frame, three bays by three floors, projecting from the stone
  const g0 = e - BAY_HALF, g1 = e + BAY_HALF, gv = 1.1, m = BAY_HALF / 3;
  k.box(g0, g0 + 0.4, 0.5, gv, 0, TOP, C.fin);
  k.box(g1 - 0.4, g1, 0.5, gv, 0, TOP, C.fin);
  k.box(g0, g1, 0.5, gv, TOP - 0.4, TOP, C.fin);
  for (const u of [e - m, e + m]) k.box(u - 0.13, u + 0.13, 0.5, gv, 0, TOP, C.fin);
  for (let f = 1; f < 3; f++) {
    const h = f * FH;
    k.box(g0, g1, 0.5, gv + 0.05, h - 0.2, h + 0.15, C.fin);                    // floor edge
    k.box(g0 + 0.4, g1 - 0.4, gv - 0.12, gv - 0.02, h + 0.15, h + 1.45, C.lattice);   // white grilles in the lower panes
    k.box(g0 + 0.4, g1 - 0.4, gv - 0.12, gv - 0.04, h + 1.45, h + FH - 0.2, C.glass);
    k.box(g0 + 0.4, g1 - 0.4, gv - 0.06, gv, h + 1.4, h + 1.5, C.fin);           // transom
    if (k.lod) for (const s of [-1, 1]) for (const u of [e + s * 2 * m - s * 0.65, e + s * 0.65]) k.box(u - 0.04, u + 0.04, gv - 0.06, gv, h + 1.5, h + FH - 0.2, C.fin);
  }
  // ground floor: dark glazed entrance under the canopy
  k.box(g0 + 0.4, g1 - 0.4, 0.5, 0.62, 0.45, FH - 0.2, C.glassDark);
  k.box(g0 + 0.4, g1 - 0.4, 0.5, 0.7, FH - 0.55, FH - 0.2, C.fin);
  // the flat canopy on two cream columns, the white sign board standing on its front edge
  const cv = 3.8, ch = 3.4;
  k.box(g0 - 0.3, g1 + 0.3, 0.5, cv, ch, ch + 0.3, C.fin);
  k.box(g0 - 0.3, g1 + 0.3, cv - 0.1, cv, ch - 0.08, ch + 0.34, C.fin);
  for (const u of [e - 2.2, e + 2.2]) k.box(u - 0.24, u + 0.24, cv - 0.75, cv - 0.27, 0.45, ch, C.fin);
  k.box(g0 - 0.1, g1 + 0.1, cv - 0.3, cv - 0.18, ch + 0.3, ch + 0.95, C.sign);
  k.text('J R D TATA MEMORIAL LIBRARY', e, ch + 0.42, 0.42, cv - 0.18, 0.05, C.letters, 0.8);
  k.box(e - 4.6, e + 4.6, 0, cv + 1.0, 0, 0.15, C.step);                          // steps
  k.box(e - 4.3, e + 4.3, 0, cv + 0.6, 0.15, 0.3, C.step);
  k.box(e - 4.0, e + 4.0, 0, cv + 0.2, 0.3, 0.45, C.step);
}

export function buildLibrary(k, C0, data, toLocal) {
  const C = {
    wall: C0.libWall || C0.libraryWall || '#efe9b4', fascia: C0.libFascia || C0.sage || '#8aa35e',
    rubble: C0.libStone || C0.rubble || '#b5aea4', jaali: C0.libJali || C0.jaali || '#9aa0a0',
    glass: C0.libGlass || '#6f8f9c', glassDark: C0.libGlassDark || C0.glassDark || '#4f6672',
    fin: C0.libFin || '#f6f0d6', lattice: C0.libLattice || '#e9e6dc', sign: C0.white || '#fbf3e2',
    letters: C0.libLetters || '#4a4a48', roof: C0.libRoof || '#d6d0c0', step: C0.concrete || '#e4d8c2',
    plinth: C0.concreteDark || '#c9bda8', hedge: C0.hedge || '#7fae6a', pine: C0.pine,
  };
  k.pattern(C.rubble, PAT.rubble).pattern(C.jaali, PAT.lattice).pattern(C.lattice, PAT.lattice);
  const b = data.buildings.find((x) => x.id === LIBRARY.id);
  const fp = b.footprint.map(toLocal);
  // the court: the OSM garden inside the outline, kept 0.3 m inside it
  const g = data.areas.find((a) => a.id === COURT_AREA);
  let court = g && g.ring.length >= 4 ? offsetRing(g.ring.map(toLocal), -0.3) : null;
  if (court && !court.every(([u, v]) => u > -28 && u < 27 && v > -29 && v < 27)) court = null;
  const holes = court ? [court] : [];

  // walls, plinth, the sage fascia (outer ring and court ring) and the roof field below its edge
  k.prism(fp, 0, TOP, C.wall, holes);
  k.prism(offsetRing(fp, 0.25), 0, 0.45, C.plinth, court ? [offsetRing(court, -0.25)] : []);
  k.prism(offsetRing(fp, 0.95), TOP, TOP + FASCIA, C.fascia, [offsetRing(fp, -0.45)]);
  if (court) k.prism(offsetRing(court, 0.45), TOP, TOP + FASCIA, C.fascia, [offsetRing(court, -0.95)]);
  k.prism(offsetRing(fp, -0.47), TOP, TOP + FASCIA - 0.18, C.roof, court ? [offsetRing(court, 0.47)] : []);

  // fins and jali on every wall except the east face, which has its own composition
  const east = new Set(fp.map((p, i) => (p[0] > EAST_U - 1.5 && fp[(i + 1) % fp.length][0] > EAST_U - 1.5 ? i : -1)));
  k.edges(fp, (len, i) => { if (!east.has(i)) finFacade(k, C, 0.6, len - 0.6); }, { minLen: 3 });
  if (court) k.edges(court, (len) => finFacade(k, C, 0.4, len - 0.4), { hole: true, minLen: 3 });

  // east face: jali wings either side of the stone panel, then the entrance composition
  k.frame(EAST_U, 0, -90, () => {
    const north = -44.5, south = 30.2;                            // the face's ends in this frame (u = -v)
    finFacade(k, C, north + 0.6, -STONE[1]);
    finFacade(k, C, -STONE[0], south - 0.6);
    entrance(k, C);
  });

  // the court: a few clipped shrubs on the lawn the ground already paints
  if (court && k.lod) {
    for (const [u, v, r] of [[-9, -12, 1.3], [6, -4, 1.1], [9, -14, 1.4], [-3, -2, 0.9]]) k.sphere(u, v, r * 0.7, r, C.hedge, 8, 6);
  }
}
