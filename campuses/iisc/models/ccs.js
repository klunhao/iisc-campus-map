// Centre for Contemporary Studies (OSM w37976778): the old tiled bungalow that also houses the
// Centre for Society and Policy ("visited by Gandhi in 1936, when this building is said to have
// been the gymkhana", a wall drawing on csp.iisc.ac.in).
// Plan and roof, from the aerial (looked at, not traced, good to about 3 m): a pitched
// Mangalore-tile roof, hipped, running north-south along the east side of the outline, with a
// short darker-tiled arm to the west at its north end; the west half of the outline is under
// trees. The model is those two roofs, not the outline's 20 x 26 m box.
// Faces, from pictures (looked at, not kept):
// - Connect, January 2015, back cover: a watercolour titled "Centre for Contemporary Studies"
//   (connect.iisc.ac.in/wp-content/uploads/2017/05/Jan2015.pdf): one storey, white walls on a
//   red brick base, a hipped end with two wide brown wooden windows of small panes, a ramp with
//   white rails along that wall, and beside it a tiled porch on white round columns with red steps.
// - csp.iisc.ac.in media, 2019 (wp-content/uploads/2019/10/CSP1..4.jpg, 2019/03/iisc-csp-aerial.jpg,
//   which rings this roof): the same porch: an open gabled verandah of weathered tiles on white
//   round columns, dark rafters, wide red steps up its long side, timber slat screens at the
//   sides by the wall, a dark timber doorway with glazed panels and a transom at its end, a steel
//   pergola with a creeper in front and a big tree hard by.
// So seen: one storey (not the map's two), white walls, brick base, window kind, the porch and
// its parts, ramp, pergola. Inferred, not fixed by a name board: that the porch is the aerial's
// west arm at the north end, climbed from the north, with the ramp along the north end wall (it
// fits the pictures' layout and the arm's darker tiles). Still assumed: the windows on the east,
// south and west faces (count and places), all heights, the arm's exact size.
// Not in the map yet: models.html?m=ccs.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, offsetRing, tree, wood } from './parts.js';

const S = { id: 'w37976778', origin: [-122.49, -578.32] };
const FRAME = [-146, -604, -100, -553];
const MAIN = [-126, -588, -114, -567], PORCH = [-133, -574, -126, -567.5];   // x0 y0 x1 y1
const PL = 0.6, FL = 4, PE = PL + 2.6;                                       // plinth, storey, porch eaves

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), fine = k.lod > 1;
  const W = { wall: C.white, timber: C0.ccsTimber || '#5d4030', brick: C0.ccsBrick || '#a9574a', old: C0.ccsOldTile || '#96624f', step: C0.ccsStep || '#b5614d' };
  const box = ([x0, y0, x1, y1]) => [...toLocal([x0, y0]), ...toLocal([x1, y1])];
  const [u0, v0, u1, v1] = box(MAIN), [pu0, pv0, pu1, pv1] = box(PORCH), top = PL + FL;
  const ring = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

  // the main wing: white walls on a brick base, hipped tile roof with dark rafters under the eaves
  k.prism(offsetRing(ring, 0.2), 0, PL, W.brick);
  k.prism(ring, PL, top, W.wall);
  k.roof(u0, u1, v0, v1, top, top + (u1 - u0) * 0.28, 'v', C.tile, { hipA: (u1 - u0) / 2, hipB: (u1 - u0) / 2, gable: W.timber, over: 0.7 });

  // a box on a wall: axis 'u' = a wall on the line u = at (west or east face), 'v' = north or
  // south; out = +1 or -1, the way the wall faces; a0..a1 along it, d0..d1 out from it
  const on = (axis, at, out, a0, a1, d0, d1, h0, h1, colour) => {
    const lo = at + out * (out > 0 ? d0 : d1), hi = at + out * (out > 0 ? d1 : d0);
    if (axis === 'u') k.box(lo, hi, a0, a1, h0, h1, colour); else k.box(a0, a1, lo, hi, h0, h1, colour);
  };
  // a wide wooden window of small panes
  const win = (axis, at, out, c, w = 1.9, h0 = PL + 1.1, h1 = PL + 2.7) => {
    on(axis, at, out, c - w / 2, c + w / 2, -0.02, 0.04, h0, h1, C.glass);
    if (!k.lod) return;
    for (const a of [c - w / 2 - 0.1, c + w / 2]) on(axis, at, out, a, a + 0.1, 0, 0.09, h0 - 0.1, h1 + 0.1, W.timber);
    for (const h of [h0 - 0.1, h1]) on(axis, at, out, c - w / 2, c + w / 2, 0, 0.09, h, h + 0.1, W.timber);
    if (!fine) return;
    for (let i = 1; i < 4; i++) on(axis, at, out, c - w / 2 + i * w / 4 - 0.03, c - w / 2 + i * w / 4 + 0.03, 0.04, 0.07, h0, h1, W.timber);
    for (let i = 1; i < 3; i++) on(axis, at, out, c - w / 2, c + w / 2, 0.04, 0.07, h0 + i * (h1 - h0) / 3 - 0.03, h0 + i * (h1 - h0) / 3 + 0.03, W.timber);
  };
  for (const u of [u0 + 3, u1 - 3]) { win('v', v1, 1, u); win('v', v0, -1, u); }          // the hipped ends: two each (north seen)
  for (let i = 0; i < 5; i++) win('u', u1, 1, v0 + (v1 - v0) * (i + 0.5) / 5);            // east
  for (let i = 0; i < 3; i++) win('u', u0, -1, v0 + (pv0 - v0) * (i + 0.5) / 3);          // west, south of the porch

  // the porch: an open gabled verandah on white round columns, its floor on the brick base
  const pc = (pv0 + pv1) / 2;
  k.box(pu0, pu1, pv0, pv1, 0, PL, W.brick);
  k.roof(pu0, pu1 + 0.3, pv0, pv1, PE, PE + 1.3, 'u', W.old, { gable: W.timber, over: 0.5 });
  for (const v of [pv0 + 0.25, pv1 - 0.25]) {
    k.box(pu0 + 0.1, pu1, v - 0.08, v + 0.08, PE - 0.2, PE, W.timber);                    // eaves beam
    for (const u of [pu0 + 0.3, (pu0 + pu1) / 2 - 0.4, pu1 - 1.8]) k.cyl(u, v, PL, PE - 0.2, 0.2, 0.18, C.trim, fine ? 12 : k.lod ? 8 : 6);
    if (fine) for (let h = PL + 0.1; h < PL + 1.7; h += 0.24) k.box(pu1 - 1.6, pu1, v - 0.04, v + 0.04, h, h + 0.12, W.timber);   // slat screens by the wall
    else if (k.lod) k.box(pu1 - 1.6, pu1, v - 0.04, v + 0.04, PL, PL + 1.7, W.timber);
  }
  if (fine) k.box(pu0 + 0.1, pu0 + 0.26, pv0 + 0.25, pv1 - 0.25, PE - 0.2, PE, W.timber);  // tie beam across the open end
  // the doorway at its end, in the main wing's wall: dark timber, glazed panels, a transom
  on('u', u0, -1, pc - 1.7, pc + 1.7, 0, 0.08, PL, PL + 2.55, W.timber);
  on('u', u0, -1, pc - 0.55, pc + 0.55, 0.08, 0.1, PL, PL + 2.1, C.darkGlass);
  if (k.lod) {
    for (const s of [-1, 1]) on('u', u0, -1, pc + s * 1.1 - 0.4, pc + s * 1.1 + 0.4, 0.08, 0.1, PL + 0.9, PL + 2.1, C.glass);
    on('u', u0, -1, pc - 1.5, pc + 1.5, 0.08, 0.1, PL + 2.2, PL + 2.5, C.glass);
  }
  // wide red steps up the porch's north side
  const s0 = pu0 + 0.5, s1 = pu1 - 2.0;
  for (let i = 0; i < 4; i++) k.box(s0, s1, pv1 + i * 0.32, pv1 + (i + 1) * 0.32, 0, PL * (4 - i) / 5, W.step);

  // the ramp along the north end wall, rising west to a landing at the porch; white rails
  const r0 = u1 - 0.5, r1 = u0 - 0.2, rv0 = v1 + 0.2, rv1 = v1 + 1.6, n = k.lod ? 10 : 4;
  for (let i = 0; i < n; i++) k.box(r0 + (r1 - r0) * (i + 1) / n, r0 + (r1 - r0) * i / n, rv0, rv1, 0, PL * (i + 1) / (n + 1), W.brick);
  k.box(s1, r1, pv1, rv1, 0, PL, W.brick);
  if (k.lod) for (let i = 0; i < n; i++) {
    const ua = r0 + (r1 - r0) * (i + 1) / n, ub = r0 + (r1 - r0) * i / n, h = PL * (i + 1) / (n + 1);
    for (const dh of [0.5, 0.95]) k.box(ua, ub, rv1 - 0.06, rv1, h + dh, h + dh + 0.06, C.trim);
    if (fine || i % 2 === 0) k.box(ub - 0.06, ub, rv1 - 0.06, rv1, h, h + 1.0, C.trim);
  }

  // the steel pergola with its creeper, before the steps
  if (k.lod) {
    const gv = pv1 + 3.4;
    for (const u of [s0, (s0 + s1) / 2, s1]) k.cyl(u, gv, 0, 3.0, 0.07, 0.07, C.trim, 6);
    k.box(s0 - 0.1, s1 + 0.1, gv - 0.04, gv + 0.04, 2.95, 3.03, C.frame);
    k.box(s0 - 0.1, s1 + 0.1, gv - 0.04, gv + 0.04, 2.5, 2.56, C.frame);
    k.box(s0 - 0.5, (s0 + s1) / 2 + 0.3, gv - 0.45, gv + 0.45, 2.3, 3.3, C.leaf);
    if (fine) k.box(s0 - 0.3, s0 + 0.5, gv - 0.3, gv + 0.3, 1.0, 2.3, C.leaf2);
  }

  // the tree hard by the porch (seen), and the wood around (a pattern, kept off the entrance)
  tree(k, pu0 - 2.5, pv1 + 5.5, 0.8, C, 2);
  const [f0, g0, f1, g1] = box(FRAME);
  wood(k, [f0, g0, f1, g1], [[[pu0, v0], [u1, v0], [u1, v1], [pu0, v1]]], [[(pu0 + u0) / 2, v1 + 5, 11]], C, { seed: 351 });
}

export default { basis: 'pictures', id: S.id, name: 'Centre for Contemporary Studies', origin: S.origin, deg: 0, build };
