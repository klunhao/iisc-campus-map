// Gymkhana (map id w1570323574). THIS IS THE OLD GYMKHANA, THE BUILDING BEFORE THE REBUILD.
// It no longer stands: IISc's Connect magazine (June 2025, "the old Gymkhana ... was recently
// demolished to make way for a new Gymkhana complex") says so, OSM (2026) tags the site
// building=construction, and the aerial (looked at, not traced) shows bare slabs and
// reinforcement on a larger outline. No picture or drawing of the new complex was found (only a
// 2022 call for architects: a multi-storey indoor sports complex of about one lakh sq ft), so
// the building modelled is the one that is documented. Swap it out when the new one is finished.
//
// Plan: NOT the map's footprint (that is the new construction site). It is the old building's
// outline from OpenStreetMap history, way 37976775 "Gymkhana" as of 2023-06 (ODbL): a block
// about 38 x 38 m turned 13.6 degrees, with a 12.7 x 25 m wing running south from it.
//
// Seen (open lane, facts read off the pictures):
// - Wikimedia Commons "File:IISC Bangalore Gymkhana.jpg" (CC0, 2022-04-20) and "File:IISc
//   Gymkhana.jpg" (CC BY-SA 4.0, 2024-02-14), both taken from the north, and "File:IISc
//   Gymkhana.JPG" (CC BY-SA 3.0, 2013, at night): peach/salmon plaster. On the east two thirds
//   of the north front a low two-storey wing (ground floor of piers and dark windows, upper
//   floor with a brick-red band to the roof) in front of a taller hall: blank wall, one band of
//   green-louvred clerestory windows under a continuous sunshade, small round vents below it,
//   and rows of salmon pyramid skylights with caps on the roof (five across). On the west third
//   a plain block a little lower than the hall, with a deep fascia, standing forward of the low
//   wing. Entrance in the low wing: a flat canopy on black posts, and a white name board
//   ("Indian Institute of Science / Gymkhana") on two tall black posts. Tall palms in front.
// Seen (look-only lane): YouTube 2QFTgBSUKMM "IISc Gymkhana detailed tour" (2022), wkYLLVkxuZA
//   "IISc Gymkhana Tour" (2020), wQsLINjQF64 "IISc Sports Complex ..." (2024-11): rough stone
//   piers beside the door, steps, the upper floor's red brick, windows on the west block's
//   return and (from inside) big barred windows towards the cricket ground on the west.
// Assumed: where the hall, the low wing and the west block meet in plan (widths read off the
//   photos, depths guessed), all heights (low wing 7.2 m, west block 10.5 m, hall 12 m), six
//   rows of skylights, the east face, and everything about the south wing and the back (two
//   plain storeys): no picture shows them. The name board is drawn with plain lines (the sign
//   font lacks K and H).
// Not in the map yet: models.html?m=gymkhana.
// Local frame: world-aligned (u east, v north), origin at the map building's centroid; the
// building itself is drawn in a frame on its north-west corner, x along the north front
// (towards the east), s the depth towards the south.
import { shell, tree } from './parts.js';

const A = [-371.1, -597.3], B = [-334.3, -606.2];      // north front, west and east corners (OSM 2023)
const W = 37.9, D = 37.9;                              // main block
const WB = 15, WBD = 31.6;                             // west block: width, depth
const FW0 = 3, FW1 = 9.5;                              // low front wing: from s to s
const H_LOW = 7.2, H_WEST = 10.5, H_HALL = 12;
const DOOR = 22.4;                                     // entrance, metres from the west corner

const build = (k, C0, b, toLocal) => {
  const C = {
    wall: C0.gymWall || '#ecb999', trim: C0.gymTrim || '#dca27c', red: C0.gymBrick || '#a5483b',
    louvre: C0.gymLouvre || '#2f7d68', glass: C0.gymGlass || '#3b4046', roof: C0.gymRoof || '#c8b9a6',
    sky: C0.gymSkylight || '#df8f7d', cap: C0.gymCap || '#d9d2c6', post: C0.gymPost || '#2b2b2e',
    board: C0.gymBoard || '#f1efe8', stone: C0.gymStone || '#a9a294', pave: C0.gymPave || '#c9a98c',
    trunk: C0.gymPalmTrunk || '#8f8a80', leaf: C0.gymPalm || '#5f8f4c', leaf2: '#5f8a45', lawn: '#8fae5a',
  };
  const a = toLocal(A), bb = toLocal(B), deg = Math.atan2(bb[1] - a[1], bb[0] - a[0]) * 180 / Math.PI;
  const rect = (x0, x1, s0, s1) => [[x0, -s0], [x1, -s0], [x1, -s1], [x0, -s1]];
  const box = (x0, x1, s0, s1, h0, h1, c) => k.box(x0, x1, -s1, -s0, h0, h1, c);
  // a face of a rectangle: wall on v = 0, outside is +v, u runs along it
  const face = (x0, x1, s0, s1, side, fn) => {
    const [u, v, d, len] = side === 'N' ? [x0, -s0, 0, x1 - x0] : side === 'E' ? [x1, -s0, -90, s1 - s0] : side === 'S' ? [x1, -s1, 180, x1 - x0] : [x0, -s1, 90, s1 - s0];
    k.frame(u, v, d, () => fn(len));
  };
  // a row of n openings along a face, between u0 and u1
  const row = (u0, u1, n, w, h0, h1, colour, { shade = 0, skip } = {}) => {
    if (!k.lod) { k.box(u0 + 0.3, u1 - 0.3, -0.02, 0.04, h0, h1, colour); return; }
    const p = (u1 - u0) / n;
    for (let j = 0; j < n; j++) {
      if (skip && skip(j)) continue;
      const c = u0 + (j + 0.5) * p;
      k.box(c - w / 2, c + w / 2, -0.02, 0.05, h0, h1, colour);
      if (shade) k.box(c - w / 2 - 0.15, c + w / 2 + 0.15, 0, shade, h1 + 0.06, h1 + 0.16, C.trim);
    }
  };
  const body = (x0, x1, s0, s1, h, par = 0.7) => shell(k, rect(x0, x1, s0, s1), [], { fl: h, floors: 1, wall: C.wall, trim: C.trim, roof: C.roof, par });

  k.frame(a[0], a[1], deg, () => {
    // ---- the five blocks ----
    body(0, WB, 0, WBD, H_WEST, 0.3);                 // west block
    body(WB, W, FW0, FW1 + 0.3, H_LOW);               // low front wing
    body(WB, W, FW1, D, H_HALL, 0.5);                 // the hall
    body(8.2, WB + 0.3, WBD - 0.3, D, H_LOW);         // back corner (assumed)
    body(8.2, 21, D - 0.3, 62.7, H_LOW);              // south wing (assumed)

    // ---- west block: deep fascia, a few openings on the front, windows on its return and west ----
    for (const s of ['N', 'E', 'S', 'W']) face(0, WB, 0, WBD, s, (len) => k.box(-0.12, len + 0.12, -0.02, 0.14, H_WEST - 1.1, H_WEST + 0.3, C.trim));
    face(0, WB, 0, WBD, 'N', (len) => {
      if (!k.lod) return;
      k.box(len - 4.6, len - 1.0, -0.02, 0.05, 4.4, 5.6, C.glass);
      k.box(len - 2.6, len - 1.4, -0.02, 0.05, 0, 2.2, C.glass);
    });
    face(0, WB, 0, FW0, 'E', (len) => { if (k.lod) for (const h of [1.0, 4.4]) k.box(0.5, len - 0.4, -0.02, 0.05, h, h + 1.4, C.glass); });
    face(0, WB, 0, WBD, 'W', (len) => { for (const h of [1.0, 4.6]) row(1.5, len - 1.5, 8, 2.4, h, h + 1.6, C.glass, { shade: 0.4 }); });

    // ---- low front wing: piers and dark windows below, windows and the red band above ----
    face(WB, W, FW0, FW1, 'N', (len) => {
      const n = 7, p = len / n, dj = Math.floor((DOOR - WB) / p);
      row(0, len, n, 2.3, 0.9, 2.5, C.glass, { skip: (j) => j === dj });
      row(0, len, n, 2.3, 4.3, 5.4, C.glass, { shade: 0.45 });
      if (k.lod) for (let j = 0; j <= n; j++) k.box(j * p - 0.22, j * p + 0.22, 0, 0.12, 0, 5.75, C.wall);
      k.box(-0.05, len + 0.05, 0, 0.1, 3.45, 3.7, C.trim);
      k.box(-0.05, len + 0.05, -0.02, 0.08, 5.75, H_LOW + 0.72, C.red);
    });
    face(WB, W, FW0, FW1, 'E', (len) => {
      k.box(-0.05, len + 0.05, -0.02, 0.08, 5.75, H_LOW + 0.72, C.red);
      for (const h of [0.9, 4.3]) row(0.4, len - 0.4, 2, 2.0, h, h + 1.2, C.glass);
    });

    // ---- the hall: clerestory of green louvres under one sunshade, round vents, fascia ----
    const clerestory = (len, n) => {
      row(0.6, len - 0.6, n, 2.0, 8.4, 9.3, C.louvre);
      k.box(0.2, len - 0.2, 0, 0.5, 9.38, 9.5, C.trim);
      k.box(0.2, len - 0.2, 0, 0.1, 8.24, 8.36, C.trim);
      if (k.lod > 1) for (let j = 0; j < 4; j++) k.box((j + 0.5) * len / 4 - 0.16, (j + 0.5) * len / 4 + 0.16, 0, 0.04, 7.6, 7.92, C.glass);
      k.box(-0.1, len + 0.1, -0.02, 0.12, H_HALL - 0.7, H_HALL + 0.5, C.trim);
    };
    face(WB, W, FW1, D, 'N', (len) => clerestory(len, 9));
    face(WB, W, FW1, D, 'E', (len) => clerestory(len, 11));                                // assumed
    for (const s of ['S', 'W']) face(WB, W, FW1, D, s, (len) => k.box(-0.1, len + 0.1, -0.02, 0.12, H_HALL - 0.7, H_HALL + 0.5, C.trim));
    // pyramid skylights with caps
    const nx = 5, ns = 6, px = (W - WB - 1.6) / nx, ps = (D - FW1 - 1.6) / ns;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ns; j++) {
      const x = WB + 0.8 + (i + 0.5) * px, s = FW1 + 0.8 + (j + 0.5) * ps;
      k.pyramid(x, -s, H_HALL + 0.24, H_HALL + 1.75, px - 0.5, ps - 0.5, C.sky);
      if (k.lod) box(x - 0.45, x + 0.45, s - 0.45, s + 0.45, H_HALL + 1.5, H_HALL + 1.9, C.cap);
    }

    // ---- the south wing and the back corner: two plain storeys (assumed) ----
    for (const s of ['E', 'S', 'W']) face(8.2, 21, D, 62.7, s, (len) => { for (const h of [1.0, 4.5]) row(0.8, len - 0.8, Math.max(2, Math.round(len / 3.6)), 1.6, h, h + 1.4, C.glass, { shade: 0.4 }); });

    // ---- the entrance: steps, stone piers, canopy on black posts, name board on tall posts ----
    const e0 = DOOR - 2.6, e1 = DOOR + 2.6, out = -1.6;                                    // canopy edge, s
    box(e0 - 0.6, e1 + 0.6, out - 0.4, FW0, 0, 0.12, C.pave);
    box(DOOR - 1.9, DOOR + 1.9, FW0 - 1.0, FW0, 0, 0.3, C.stone);
    box(DOOR - 1.9, DOOR + 1.9, FW0 - 1.4, FW0 - 1.0, 0, 0.16, C.stone);
    box(DOOR - 1.25, DOOR + 1.25, FW0 - 0.06, FW0 + 0.05, 0.3, 2.9, C.glass);
    k.withPat(2, () => { for (const d of [-1.7, 1.7]) box(DOOR + d - 0.4, DOOR + d + 0.4, FW0 - 0.3, FW0 + 0.05, 0, 3.3, C.stone); });
    box(e0, e1, out, FW0, 3.3, 3.85, C.wall);
    for (const d of [-2.3, 2.3]) {
      box(DOOR + d - 0.17, DOOR + d + 0.17, out, out + 0.34, 0, 6.1, C.post);
      box(DOOR + d - 0.17, DOOR + d + 0.17, FW0 - 2.4, FW0 - 2.06, 0, 3.3, C.post);
    }
    box(DOOR - 1.9, DOOR + 1.9, out - 0.02, out + 0.1, 4.9, 6.0, C.board);
    if (k.lod) {
      box(DOOR - 1.5, DOOR + 1.5, out - 0.05, out - 0.02, 5.55, 5.7, C.post);
      box(DOOR - 1.2, DOOR + 1.2, out - 0.05, out - 0.02, 5.1, 5.35, C.post);
    }

    // ---- palms and a tree in front (a few, as in the photos) ----
    if (k.lod) for (const [x, s, h] of [[13.5, -7, 13], [15.5, -9.5, 12], [30, -8, 14], [32, -10.5, 12.5], [34, -7.5, 13.5]]) {
      k.cyl(x, -s, 0, h, 0.32, 0.22, C.trunk, 6);
      k.sphere(x, -s, h + 0.4, 2.6, C.leaf, 7, 4);
    }
    tree(k, 6, 12, 0.7, C, 1);
  });
};

export default { basis: 'pictures', id: 'w1570323574', name: 'Gymkhana (old building, before the rebuild)', origin: [-343.36, -634.29], deg: 0, build };
