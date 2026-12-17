// Chemical Sciences Building (OSM r9675593), the large complex in the north, opened 2019.
// Evidence in ref/models.md.
//
// Seen (look-only, nothing kept):
// - ipc.iisc.ac.in, the Inorganic and Physical Chemistry department's own pictures of the
//   building (home page and includes/images/csb/): a ground storey of terracotta-orange textured
//   plaster under cream upper floors; dark windows, the ground-floor ones in cream surrounds, the
//   upper ones beside terracotta strips; in the middle of the west front a half-round bay of dark
//   blue glass two storeys tall on the terracotta base, a glass half-cone over it, and behind it
//   the hall block standing above the roof under a grey metal roof with a deep curved edge; in a
//   court, a stair tower of blue glass the full height. Its plan sketch puts the round bay on the
//   side that faces Physics (west).
// - YouTube 8FFqvCQmO4U "Physics Department || Indian Institute of Science Bangalore" (2021), the
//   opening seconds, named there as the new chemical science building: the south-west corner from
//   the road, same terracotta base and cream floors, four storeys.
// - IISc campus notice (iisc.ac.in/campus-communication, 2019): framed structure, ground + 3
//   floors, 19 m high. So four storeys of 4.3 m here.
// - The aerial (looked at, not traced): matches the OSM outline and its three courts to about
//   3 m: flat tan roofs with white frames over their terraces, the hall's pale roof with a shallow
//   curve on the west side, a dark glazed shape on the hall's court side (taken as the glass stair
//   tower), a drive into the middle court, and a small hipped tiled roof on the east side.
// Assumed: the window rhythm; the size of the glass bay (it lies in shadow on the aerial) and the
// door at its foot; that the glass tower of the picture is the one on the hall's court side. Not
// modelled: the open links on round columns between blocks, the tall recesses with AC units.
// Not in the map yet: models.html?m=chemsci.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, wood, tree, offsetRing } from './parts.js';

const FRAME = [-185, 385, -40, 600];
const TILED = [-79, 505, -64, 521];                 // x0 y0 x1 y1: the hipped tile roof on the aerial
const TERRACES = [[-150, 548, -128, 566], [-98, 538, -76, 556], [-92, 482, -72, 500], [-148, 458, -126, 476], [-102, 418, -82, 436]];
const HALL = [[-142, 497], [-144.3, 503.5], [-145.2, 510], [-144.3, 516.5], [-142, 523], [-118, 523], [-118, 497]];   // its west side the shallow curve
const BAY = [-145, 510], BAY_R = 8;                 // the half-round glass bay on the west front
const STAIR = [-116, 505.5, -110.5, 516];           // the glass stair tower in the middle court
const FL = 4.3, FLOORS = 4, P = 0.3;
const COL = { cream: '#efe6d2', terra: '#c9774f', blue: '#2f5f78', cone: '#8fb6c4', metal: '#b9bdbd', mullion: '#dfe6e8' };

const quad = (k, u0, u1, v, h0, h1, colour) => k.poly([[u0, v, h0], [u1, v, h0], [u1, v, h1], [u0, v, h1]], colour, [(u0 + u1) / 2, v - 1, h0]);

// Window bays as flat panels (the building has about a kilometre of wall): ground-floor windows
// in cream surrounds on the terracotta, upper windows beside a terracotta strip.
function faces(k, C, ring, hole) {
  k.edges(ring, (len) => {
    if (len < 4.5) return;
    const n = Math.max(1, Math.round(len / 4.2)), p = len / n;
    for (let f = 0; f < FLOORS; f++) {
      const h = f * FL;
      if (!k.lod) { quad(k, p * 0.3, len - p * 0.3, 0.04, h + 1.2, h + 2.9, C.glass); continue; }
      for (let j = 0; j < n; j++) {
        const c = (j + 0.5) * p;
        if (f === 0) {
          if (k.lod > 1) quad(k, c - 1.15, c + 1.15, 0.03, h + 0.9, h + 3.2, COL.cream);
          quad(k, c - 0.75, c + 0.75, 0.05, h + 1.1, h + 3.0, C.glass);
          continue;
        }
        quad(k, c - 1.0, c + 0.7, 0.04, h + 1.1, h + 2.9, C.glass);
        if (k.lod > 1 && !hole) k.box(c + 0.7, c + 1.15, 0, 0.15, h + 0.8, h + 3.2, COL.terra); else quad(k, c + 0.7, c + 1.15, 0.04, h + 0.8, h + 3.2, COL.terra);
      }
    }
  }, { hole });
}

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const fp = b.footprint.map(toLocal), holes = (b.holes || []).map((h) => h.map(toLocal));
  const top = P + FL * FLOORS, seg = k.lod > 1 ? 24 : k.lod ? 16 : 10;
  k.prism(offsetRing(fp, 0.4), 0, P, C.concrete, holes);
  k.lift(P, () => {
    shell(k, fp, holes, { fl: FL, floors: FLOORS, wall: COL.cream, base: COL.terra, trim: C.trim, roof: C.flatRoof, parapet: COL.cream });
    faces(k, C, fp, false);
    for (const h of holes) faces(k, C, h, true);
  });
  // the courts: lawn and trees in the north and south ones, the drive in the middle one
  holes.forEach((h, i) => {
    k.flat(h, 0.05, i === 1 ? C.paver : C.lawn);
    if (i !== 1) { const us = h.map((q) => q[0]), vs = h.map((q) => q[1]), u = (Math.min(...us) + Math.max(...us)) / 2, v = (Math.min(...vs) + Math.max(...vs)) / 2; tree(k, u - 3, v + 2, 0.8, C, i); if (k.lod) tree(k, u + 4, v - 3, 0.7, C, i + 1); }
  });

  // the hall block: above the roof, under a grey metal roof with a deep edge
  const hall = HALL.map(toLocal), hh = top + 3.4;
  k.prism(hall, top, hh, COL.cream);
  k.prism(offsetRing(hall, 0.9), hh, hh + 1.0, COL.metal);
  if (k.lod) k.edges(hall, (len) => { if (len > 20) for (let u = 3; u < len - 1.5; u += 4.2) quad(k, u - 0.6, u + 0.6, 0.04, top + 1.0, top + 2.4, C.glass); });

  // the half-round glass bay in front of it: terracotta base, two storeys of blue glass, a glass half-cone
  const [bu, bv] = toLocal(BAY), g0 = P + FL, g1 = P + FL * 3;
  k.cyl(bu, bv, 0, g0, BAY_R, BAY_R, COL.terra, seg);
  k.cyl(bu, bv, g0, g1, BAY_R, BAY_R, COL.blue, seg);
  k.cyl(bu, bv, g1, g1 + 0.3, BAY_R + 0.25, BAY_R + 0.25, COL.cream, seg);
  k.cyl(bu, bv, g1 + 0.3, g1 + 4.3, BAY_R - 0.3, 0.5, COL.cone, seg);
  k.cyl(bu, bv, g0 - 0.15, g0 + 0.15, BAY_R + 0.2, BAY_R + 0.2, COL.cream, seg);
  if (k.lod > 1) {
    k.cyl(bu, bv, g0 + FL - 0.1, g0 + FL + 0.1, BAY_R + 0.06, BAY_R + 0.06, COL.mullion, seg);
    for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + i / 8 * Math.PI, u = bu + (BAY_R + 0.03) * Math.cos(a), v = bv + (BAY_R + 0.03) * Math.sin(a); k.box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, g0, g1, COL.mullion); }
  }
  // a glazed door at its foot, and steps (assumed)
  k.box(bu - BAY_R - 0.08, bu - BAY_R + 0.3, bv - 1.4, bv + 1.4, P, P + 2.7, C.glass);
  k.box(bu - BAY_R - 1.6, bu - BAY_R + 0.2, bv - 2.4, bv + 2.4, 0, P, C.concrete);
  if (k.lod) k.box(bu - BAY_R - 1.8, bu - BAY_R + 0.3, bv - 2.2, bv + 2.2, P + 2.9, P + 3.1, COL.cream);

  // the glass stair tower in the middle court
  const [s0, t0] = toLocal([STAIR[0], STAIR[1]]), [s1, t1] = toLocal([STAIR[2], STAIR[3]]);
  k.box(s0, s1, t0, t1, 0, top + 1.2, COL.blue);
  k.box(s0 - 0.15, s1 + 0.15, t0 - 0.15, t1 + 0.15, top + 1.2, top + 1.45, COL.cream);
  if (k.lod > 1) for (let f = 1; f <= FLOORS; f++) k.box(s0 - 0.04, s1 + 0.04, t0 - 0.04, t1 + 0.04, P + f * FL - 0.08, P + f * FL + 0.08, COL.mullion);

  // the small hipped tile roof on the east side
  const [a0, b0] = toLocal([TILED[0], TILED[1]]), [a1, b1] = toLocal([TILED[2], TILED[3]]);
  k.box(a0, a1, b0, b1, 0, 4.2, COL.cream);
  k.roof(a0, a1, b0, b1, 4.2, 7, 'v', C.tile, { hipA: 6, hipB: 6, over: 0.6 });
  // the white frames over the roof terraces
  if (k.lod) for (const t of TERRACES) {
    const [u0, v0] = toLocal([t[0], t[1]]), [u1, v1] = toLocal([t[2], t[3]]);
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) k.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, top, top + 3, C.trim);
    k.box(u0 - 0.3, u1 + 0.3, v0 - 0.3, v0 + 0.3, top + 3, top + 3.3, C.trim); k.box(u0 - 0.3, u1 + 0.3, v1 - 0.3, v1 + 0.3, top + 3, top + 3.3, C.trim);
    if (k.lod > 1) for (let u = u0 + 3; u < u1; u += 3) k.box(u - 0.12, u + 0.12, v0, v1, top + 3.05, top + 3.25, C.trim);
  }
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[bu - 12, bv, 14]], C, { seed: 227, step: 13 });
}

export default { basis: 'pictures', id: 'r9675593', name: 'Chemical Sciences Building', origin: [-110.2, 499.9], deg: 0, build };
