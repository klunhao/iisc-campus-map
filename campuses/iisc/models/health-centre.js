// Health Centre (OSM w37976777).
// Seen on the Health Centre's own site (looked at, not kept): the home page banner
// (healthcentre.iisc.ac.in, assets/img/slide/banner1.jpg) and four pictures of its gallery
// (gallery.php: 7, 9, 13, 15; undated, about 2022 to 2025), all with the name on the building.
// They show: brick-red walls with horizontal courses; a two-storey block at the entrance, its
// upper floor a band of three grilled windows under one cream sunshade, a white three-language
// board below them; a cream flat porch slab with a deep fascia carrying the name in red
// letters, on cream piers, glazed doors and notice boards behind; a one-storey wing to the
// right of the porch with a cream band above cream-framed windows; a sheet-roofed shelter to
// the left, where the ambulance stands; a green name board on posts and a big leaning tree in
// front, a paved forecourt up to the road.
// The aerial (looked at, not traced) shows only tree crowns over the outline, a plain
// 22 x 18 m box, so the plan is still that box, split by eye into the two-storey block (east
// 10 m) and the one-storey wing (west).
// Still assumed: that the front faces north to Madhuka Marg, which runs 10 m from the outline
// (the pictures show a road along the front but nothing fixes the compass side), hence which
// end the two-storey block is; the depth of both parts; the side and back faces; flat roofs.
// Pale roofs or paving show just east of the outline (x -192..-178, y -598..-558): the
// building may really reach there.
// Not in the map yet: models.html?m=health-centre.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, windows, wood, tree, bounds } from './parts.js';
import { PAT } from '../../../src/world3d/landmarks/kit.js';

const FRAME = [-226, -586, -176, -540];
const FL = 3.3, PL = 0.3, BLOCK = 10;

function build(k, C0, b, toLocal) {
  const C = { ...hostelColours(C0), brick: C0.hcBrick || '#b0403a', creamy: C0.hcCream || '#ece3c4', red: C0.hcRed || '#b3263a', green: C0.hcGreen || '#2e8b57', sheet: C0.hcSheet || '#cfcac0' };
  k.pattern(C.brick, PAT.brick);
  const fp = b.footprint.map(toLocal), [u0, v0, u1, v1] = bounds(fp), us = u1 - BLOCK;
  const wing = [[u0, v0], [us, v0], [us, v1], [u0, v1]], block = [[us, v0], [u1, v0], [u1, v1], [us, v1]];
  k.box(u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, 0, PL, C.concrete);
  const body = (ring, floors) => {
    const [a0, c0, a1, c1] = bounds(ring), top = PL + FL * floors;
    k.box(a0, a1, c0, c1, PL, top, C.brick);
    for (let f = 1; f <= floors; f++) k.box(a0 - 0.12, a1 + 0.12, c0 - 0.12, c1 + 0.12, PL + f * FL - 0.3, PL + f * FL, C.creamy);   // the cream band
    k.box(a0, a1, c0, c1, top, top + 0.7, C.brick);                                                                           // parapet
    k.box(a0 + 0.25, a1 - 0.25, c0 + 0.25, c1 - 0.25, top + 0.2, top + 0.72, C.flatRoof);
    return top;
  };
  body(wing, 1);
  const top = body(block, 2);
  const o = { fl: FL, h0: PL, glass: C.glass, trim: C.creamy, frame: C.creamy, pitch: 3.6, w: 1.5, hh: 1.25, sill: 1.0, shade: 0.4 };
  windows(k, wing, { ...o, floors: 1, skip: (i) => i === 1 });
  windows(k, block, { ...o, floors: 2, skip: (i) => i >= 2 });

  // the front of the two-storey block (north): the window band upstairs, the board, the porch
  const m = (us + u1) / 2, h2 = PL + FL;
  k.box(us + 1.6, u1 - 1.2, v1 - 0.02, v1 + 0.05, h2 + 1.0, h2 + 2.3, C.glass);
  k.box(us + 1.3, u1 - 0.9, v1, v1 + 0.6, h2 + 2.38, h2 + 2.5, C.creamy);                    // one sunshade over the band
  if (k.lod) {
    for (const u of [us + 1.6, us + 4.0, us + 6.4, u1 - 1.2]) k.box(u - 0.14, u + 0.14, v1, v1 + 0.08, h2 + 1.0, h2 + 2.3, C.brick);   // piers between the three windows
    if (k.lod > 1) for (let h = h2 + 1.2; h < h2 + 2.3; h += 0.22) k.box(us + 1.6, u1 - 1.2, v1 + 0.05, v1 + 0.07, h, h + 0.03, C.trim);   // grilles
    k.box(us + 1.3, u1 - 0.9, v1, v1 + 0.15, h2 + 0.9, h2 + 1.0, C.creamy);                  // sill
  }
  k.box(m - 1.4, m + 1.4, v1, v1 + 0.1, h2 - 0.25, h2 + 0.85, C.signText);                  // the white board
  if (k.lod) for (const h of [h2 + 0.5, h2 + 0.22, h2 - 0.05]) k.box(m - 1.0, m + 1.0, v1 + 0.1, v1 + 0.12, h, h + 0.12, C.sign);
  const P0 = us + 0.6, P1 = u1 - 0.4, PV = v1 + 3.2, PH = PL + 2.75;
  k.box(us, u1, v1, PV + 0.3, 0, PL, C.concrete);                                             // the porch floor
  k.box(P0 + 0.9, P1 - 0.9, v1 - 0.04, v1 + 0.06, PL, PL + 2.5, C.darkGlass);                // glazed doors and notice boards
  if (k.lod) for (let u = P0 + 0.9; u <= P1 - 0.85; u += (P1 - P0 - 1.8) / 4) k.box(u - 0.07, u + 0.07, v1 + 0.06, v1 + 0.12, PL, PL + 2.6, C.door);
  k.box(P0, P1, v1, PV, PH, PH + 0.95, C.creamy);                                             // the slab with its deep fascia
  for (const u of [P0 + 0.25, P1 - 0.25]) for (const v of [v1 + 0.3, PV - 0.3]) k.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, PL, PH, C.creamy);
  if (k.lod) for (const [a, c] of [[m - 2.3, m - 0.25], [m + 0.25, m + 2.3]]) k.box(a, c, PV, PV + 0.03, PH + 0.42, PH + 0.68, C.red);   // the name, two words in red
  k.box(u0, u1 + 5.5, v1 + 0.3, v1 + 9.5, 0, 0.04, C.paver);                                 // the forecourt, up to the road

  if (k.lod) {
    // the sheet-roofed shelter east of the porch
    const s0 = u1 + 0.6, s1 = u1 + 5.2, t0 = v1 - 4.5, t1 = v1 + 1.0;
    for (const u of [s0 + 0.1, s1 - 0.1]) for (const v of [t0 + 0.1, t1 - 0.1]) k.cyl(u, v, 0, 2.7, 0.06, 0.06, C.rail, 6);
    k.box(s0 - 0.3, s1 + 0.3, t0 - 0.3, t1 + 0.3, 2.7, 2.8, C.sheet);
    // the green name board on posts, in front of the wing
    const g = us - 4.5, gv = v1 + 4.2;
    for (const u of [g - 0.9, g + 0.9]) k.cyl(u, gv, 0, 1.9, 0.04, 0.04, C.rail, 5);
    k.box(g - 1.0, g + 1.0, gv - 0.04, gv + 0.04, 1.0, 1.9, C.green);
    if (k.lod > 1) k.box(g - 0.8, g + 0.8, gv + 0.04, gv + 0.05, 1.15, 1.3, C.signText);
  }
  tree(k, us - 3.4, v1 + 4.6, 0.85, C, 1);                                                    // the big tree by the porch

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[m, v1 + 6, 11], [us - 5, v1 + 6, 9], [u1 + 4, v1, 6]], C, { seed: 311, step: 13 });
}

export default { basis: 'pictures', id: 'w37976777', name: 'Health Centre', origin: [-200.74, -563.69], deg: 0, build };
