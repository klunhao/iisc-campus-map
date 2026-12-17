// Electrical Engineering (EE, OSM r8727295).
// Plan and roofs, from the aerial (looked at, not traced, good to about 3 m): it matches the OSM
// outline and its court for the main quadrangle: flat terracotta roofs, a white roof on the
// north wing, solar panels on the west spine and the south block, trees in the court. The
// outline's long strip to the west is wrong: it lies about 10 m south of the wing that is there
// (terracotta roof with solar panels, along the south of the CSA court; CSA's own floor plan
// marks that side of its lawn "Department of Electrical Engineering"). That wing is redrawn
// here where the aerial shows it, and the strip and its small box at the west end are left out.
//
// Faces, seen in pictures of the entrance (looked at, not kept): three Commons photos "Indian
// Institute of Science - Electrical Engineering Department" 1 to 3 (CC0, taken May 2011), and
// the department's own "ElevationEE" picture and home-page banner (ee.iisc.ac.in/about-department,
// 2021); all show the name on the canopy. An old black-and-white view on the same page
// ("sidepanel-aboutus-history") shows the entrance block with a long wing on either side.
//  - Walls: pale buff-grey stone blocks in even courses, no plaster.
//  - The entrance block: a tall, nearly blank ground storey; the upper storey stands back about
//    a metre behind a teal cornice band, with five pale-blue casement windows between block
//    piers under one long sunshade; teal roof edge. It stands a little above the wings.
//  - A wide flat canopy with a teal fascia over a glazed entrance about 5.5 m wide (a folding
//    grille in 2011), three steps, the name in block letters standing on the canopy's front edge
//    (red in 2011, white in 2021: white here), thin white splayed poles under the canopy's outer
//    corners (2021), a stone-walled raised bed beside it and a navy name board on posts in front.
//  - The wings: two storeys, each a long band of windows under a continuous sunshade (teal
//    where the 2021 picture catches one), as the old view shows on both wings.
// Two storeys: the map's override (counted on the photo), and the pictures agree.
//
// Inferred, not seen directly: that this block is the quadrangle's north-east corner and faces
// north onto Mirinji Marg. The pictures show a road passing in front, a second face running back
// on the left and cycle parking to the right; the map has the road along the north, the long
// east face, and cycle parking north of the north wing. No picture names the side.
// Still assumed: the window bands on every face not in the pictures (south, west, the court,
// the west wing); the block's size (13 m by 10.5 m, from the pictures' proportions and the
// redder roof patch on the aerial); the side door on the east, placed on the steps OSM maps
// there (w700172519), its look a guess. The older model's doorway on the south was a guess and
// is gone.
// Not in the map yet: models.html?m=ee.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, solar, offsetRing } from './parts.js';
import { PAT, ringArea } from '../../../src/world3d/landmarks/kit.js';

const V = { id: 'r8727295', origin: [605.6, -638.3] };
const MAIN = [[570, -608], [656, -602], [660, -661], [593, -666], [593, -671], [580, -672], [580, -667], [573, -667], [572, -646]];
const WING = [[506, -651], [573, -648], [573, -662], [507, -665]];
const WHITE = [[597, -605.5], [641, -602.5], [641.5, -610.5], [597.5, -613.5]];
const PANELS = [[[578, -610], [596, -611], [597, -665], [579, -665]], [[608, -642], [643, -640], [644, -660], [609, -662]], [[516, -650], [560, -648], [561, -663], [517, -665]]];
const FL = 3.6, FLOORS = 2, PLINTH = 0.3;
// the entrance block: its south-west corner (campus metres) and the direction of the north face
const BLOCK = { at: [644.56, -611.18], deg: 4, w: 13, d: 10.5, h1: 5.0, h2: 8.7, back: 0.9 };
const SIDE_DOOR = [659.9, -654];

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, wall: C0.eeWall || '#d9d2b4', teal: C0.eeTeal || '#3f8f8f', blue: C0.eeShutter || '#8fa9bd', slab: C0.eeSlab || '#efece4',
    letters: C0.eeLetters || '#f6f4ef', navy: C0.eeBoard || '#27306b', pole: '#f4f4f0' };
  k.pattern(C.wall, PAT.blocks);
  k.pattern(C.granite, PAT.blocks);
  const main = MAIN.map(toLocal), wing = WING.map(toLocal), holes = (b.holes || []).map((h) => h.map(toLocal));
  const o = { fl: FL, floors: FLOORS, wall: C.wall, parapet: C.wall, trim: C.teal, roof: C.tile };
  const [bu, bv] = toLocal(BLOCK.at);
  // the stretch [a, z] of an edge (from p towards q) that is clear of the entrance block
  const rad = BLOCK.deg * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
  const under = ([u, v]) => { const x = (u - bu) * cs + (v - bv) * sn, y = -(u - bu) * sn + (v - bv) * cs; return x > -1 && x < BLOCK.w + 1 && y > -1 && y < BLOCK.d + 1; };
  const clear = (p, q, len) => {
    let a = null, z = null;
    for (let t = 0; t <= len; t += 0.5) if (!under([p[0] + (q[0] - p[0]) * t / len, p[1] + (q[1] - p[1]) * t / len])) { if (a === null) a = t; z = t; }
    return a === null ? null : [a, Math.min(len, z + 0.49)];
  };

  // a long band of windows under one sunshade, on each floor of an edge
  const bands = (from, to) => {
    if (to - from < 5) return;
    for (let f = 0; f < FLOORS; f++) {
      const h = f * FL, a = from + 0.8, z = to - 0.8;
      k.box(a, z, -0.02, 0.04, h + 1.0, h + 2.5, C.glass);
      k.box(a - 0.4, z + 0.4, 0, 0.6, h + 2.58, h + 2.7, C.teal);
      if (!k.lod) continue;
      const n = Math.max(1, Math.round((z - a) / 3.2)), p = (z - a) / n;
      for (let j = 1; j < n; j++) k.box(a + j * p - 0.22, a + j * p + 0.22, 0, 0.08, h + 1.0, h + 2.5, C.wall);   // block piers
      if (k.lod > 1) {
        k.box(a - 0.1, z + 0.1, 0, 0.1, h + 0.9, h + 1.0, C.teal);                                           // sill band
        for (let j = 0; j < n; j++) k.box(a + (j + 0.5) * p - 0.03, a + (j + 0.5) * p + 0.03, 0.04, 0.07, h + 1.0, h + 2.5, C.frame);
      }
    }
  };

  let top = 0;
  for (const [ring, hs] of [[main, holes], [wing, []]]) {
    k.prism(offsetRing(ring, 0.4), 0, PLINTH, C.granite, hs);
    k.lift(PLINTH, () => {
      top = PLINTH + shell(k, ring, hs, o);
      const swap = ringArea(ring) > 0;                                  // as k.edges walks it
      k.edges(ring, (len, i) => {
        const p = ring[i], q = ring[(i + 1) % ring.length], c = swap ? clear(q, p, len) : clear(p, q, len);
        if (c) bands(c[0], c[1]);
      });
      for (const h of hs) k.edges(h, (len) => bands(0, len), { hole: true });
    });
  }
  k.flat(WHITE.map(toLocal), top + 0.26, C.whiteRoof);
  for (const r of PANELS) solar(k, r.map(toLocal), [], top, C.solar);
  for (const h of holes) k.flat(h, 0.06, C.lawn);

  // ---- the entrance block, in its own frame: u east along the north face, v north ----
  const B = BLOCK, s = B.back;
  k.frame(bu, bv, B.deg, () => {
    k.box(0, B.w, 0, B.d, 0, B.h1, C.wall);                                              // tall blank ground storey
    k.box(-0.1, B.w + 0.1, 0, B.d + 0.1, B.h1 - 0.14, B.h1, C.teal);                     // teal cornice band
    k.box(s, B.w - s, 0, B.d - s, B.h1, B.h2, C.wall);                                   // upper storey, set back
    k.box(s - 0.2, B.w - s + 0.2, -0.1, B.d - s + 0.2, B.h2, B.h2 + 0.2, C.teal);        // roof edge
    k.box(s, B.w - s, 0, B.d - s, B.h2 + 0.2, B.h2 + 0.24, C.tile);
    const sill = B.h1 + 0.95, wh = 1.5, vN = B.d - s;
    // upper windows: five on the north face, four on each side, under one sunshade each
    const row = (n, a, z, put) => { for (let j = 0; j < n; j++) put(a + (z - a) * (j + 0.5) / n); };
    row(5, s + 0.3, B.w - s - 0.3, (c) => {
      k.box(c - 0.6, c + 0.6, vN - 0.02, vN + 0.05, sill, sill + wh, C.glass);
      if (k.lod > 1) for (const d of [-0.75, 0.75]) k.box(c + d - 0.15, c + d + 0.15, vN, vN + 0.3, sill, sill + wh, C.blue);   // open casements
    });
    k.box(s, B.w - s, vN, vN + 0.7, sill + wh + 0.1, sill + wh + 0.22, C.teal);
    for (const [u, dir] of [[B.w - s, 1], [s, -1]]) {
      row(4, 1.2, vN - 0.6, (c) => k.box(u - 0.05 * (dir < 0 ? 1 : -0.4), u + 0.05 * (dir > 0 ? 1 : -0.4), c - 0.6, c + 0.6, sill, sill + wh, C.glass));
      k.box(Math.min(u, u + dir * 0.7), Math.max(u, u + dir * 0.7), 0.8, vN, sill + wh + 0.1, sill + wh + 0.22, C.teal);
    }
    // the canopy over the west two-thirds of the face, a little past the corner
    const c0 = -0.4, c1 = 9.4, cd = 3.5, ch = 3.75, ct = 0.45, d0 = 1.8, d1 = 7.3;
    k.box(c0, c1, B.d, B.d + cd, ch, ch + ct, C.slab);
    k.box(c0 - 0.06, c1 + 0.06, B.d + cd, B.d + cd + 0.08, ch - 0.03, ch + ct + 0.05, C.teal);
    for (const u of [c0 - 0.06, c1 - 0.02]) k.box(u, u + 0.08, B.d, B.d + cd + 0.08, ch - 0.03, ch + ct + 0.05, C.teal);
    k.box(d0, d1, B.d - 0.02, B.d + 0.06, 0.45, 3.5, C.glass);                           // glazed entrance
    k.box(d0 - 0.3, d1 + 0.3, B.d, B.d + 0.1, 3.5, ch, C.teal);
    k.box(d0 - 0.6, d1 + 0.6, B.d, B.d + 1.5, 0, 0.45, C.concrete);                      // steps
    for (let i = 0; i < 2; i++) k.box(d0 - 0.8 - i * 0.2, d1 + 0.8 + i * 0.2, B.d + 1.5 + i * 0.4, B.d + 1.9 + i * 0.4, 0, 0.3 - i * 0.15, C.concrete);
    if (k.lod) {
      for (let j = 1; j < 5; j++) k.box(d0 + (d1 - d0) * j / 5 - 0.04, d0 + (d1 - d0) * j / 5 + 0.04, B.d + 0.06, B.d + 0.1, 0.45, 3.5, C.slab);
      k.box(d0, d1, B.d + 0.06, B.d + 0.1, 2.4, 2.48, C.slab);
      // thin white poles splayed under the canopy's outer corners
      const vp = B.d + cd - 0.4;
      for (const up of [c0 + 0.9, c1 - 0.9]) for (const lean of [-0.7, 0, 0.7]) {
        const a = [up, vp, 0.1], z = [up + lean, vp, ch], w = 0.05;
        k.poly([[a[0] - w, vp, a[2]], [a[0] + w, vp, a[2]], [z[0] + w, vp, z[2]], [z[0] - w, vp, z[2]]], C.pole, [up, vp - 1, 2]);
        k.poly([[a[0] - w, vp, a[2]], [a[0] + w, vp, a[2]], [z[0] + w, vp, z[2]], [z[0] - w, vp, z[2]]], C.pole, [up, vp + 1, 2]);
        k.poly([[a[0], vp - w, a[2]], [a[0], vp + w, a[2]], [z[0], vp + w, z[2]], [z[0], vp - w, z[2]]], C.pole, [up - 2, vp, 2]);
        k.poly([[a[0], vp - w, a[2]], [a[0], vp + w, a[2]], [z[0], vp + w, z[2]], [z[0], vp - w, z[2]]], C.pole, [up + 2, vp, 2]);
      }
      // the stone-walled raised bed west of the steps, and the navy board on posts to the east
      k.box(-7, -1.6, B.d + 3.2, B.d + 6.2, 0, 0.7, C.granite);
      k.box(-6.7, -1.9, B.d + 3.5, B.d + 5.9, 0.7, 0.78, C.lawn);
      k.box(10.6, 14.2, B.d + 6.0, B.d + 6.1, 0.5, 1.7, C.navy);
      k.box(10.6, 14.2, B.d + 5.98, B.d + 6.12, 1.75, 2.1, C.navy);
      for (const u of [10.7, 14.1]) k.box(u - 0.04, u + 0.04, B.d + 6.0, B.d + 6.08, 0, 2.1, C.rail);
    }
    if (k.lod > 1) k.text('ELECTRICAL ENGINEERING', (c0 + c1) / 2, ch + ct + 0.07, 0.4, B.d + cd - 0.05, 0.06, C.letters, 0.92);
  });

  // ---- the side door on the east face, where OSM maps steps ----
  const [du, dv] = toLocal(SIDE_DOOR);
  k.frame(du, dv, -86, () => {            // u south along the east face, v east (out)
    k.box(-0.9, 0.9, -0.05, 0.08, PLINTH, 2.6, C.glass);
    k.box(-1.3, 1.3, 0, 1.2, 2.75, 2.87, C.teal);
    k.box(-1.3, 1.3, 0, 1.2, 0, PLINTH, C.concrete);
    k.box(-1.3, 1.3, 1.2, 1.6, 0, PLINTH / 2, C.concrete);
  });
}

export default { basis: 'pictures', id: V.id, name: 'Electrical Engineering', origin: V.origin, deg: 0, build };
