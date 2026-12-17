// Rohini (LR-Block, OSM w346811781): a C-shaped hostel round a forecourt that opens west.
// Evidence in ref/models.md. A one-shot walk-through video (2022, looked at, not kept) shows:
// a gateway of grey granite block masonry with a blue ROHINI board; ground-floor walls of the
// same masonry with small square openings; white plaster above, on round white columns, with
// white balcony walls; courts paved in red tile; and a round stepped court, an amphitheatre of
// red-tile steps. The aerial shows that round court as a circle about 12 m across near the
// middle, under a pale frame, and flat terracotta roofs.
// Three storeys (stone ground floor and two white floors in the video); Open Buildings sees a
// third of the roof (median 4.5 m), so the height is a weak reading.
// Not in the map yet: dev/model.html?m=rohini.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, stone, shell, windows, circle, wood, board, offsetRing } from './parts.js';

const R = { id: 'w346811781', origin: [-206.29, -261.89] };
const FRAME = [-250, -302, -170, -226];
const COURT = [-203, -255], COURT_R = 6;                 // the round stepped court (aerial)
// small square courts: the plan board on the hostel wall (seen in the video, read roughly) shows a
// grid of rooms round several; these three are placed where the aerial shows gaps in the roof
const COURTS = [[[-213.5, -277], [-208.5, -277], [-208.5, -263], [-213.5, -263]], [[-197, -276], [-192, -276], [-192, -263], [-197, -263]], [[-221, -251], [-213.5, -251], [-213.5, -243.5], [-221, -243.5]]];
const GATE = [[-235.2, -256.2], [-235.8, -277.9]];       // across the mouth of the forecourt
const FL = 3.2, FLOORS = 3;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  stone(k, C.granite);
  const fp = b.footprint.map(toLocal), c = toLocal(COURT), seg = k.lod > 1 ? 32 : k.lod ? 20 : 12;
  const hole = circle(c, COURT_R, seg), courts = COURTS.map((r) => r.map(toLocal)), holes = [hole, ...courts];
  const o = { fl: FL, floors: FLOORS, wall: C.white, base: C.granite, trim: C.trim, roof: C.tile, glass: C.glass, frame: C.frame, small: true, pitch: 3.4 };
  k.prism(offsetRing(fp, 0.4), 0, 0.3, C.granite, holes);
  for (const r of courts) k.flat(r, 0.05, C.pave);
  k.lift(0.3, () => {
    const top = shell(k, fp, holes, o);
    windows(k, fp, o);
    for (const r of courts) windows(k, r, { ...o, small: false, from: 1 }, { hole: true });
    // white balcony walls on the upper floors, proud of the wall, on the long faces
    if (k.lod) k.edges(fp, (len) => { if (len < 18) return; for (let f = 1; f < FLOORS; f++) k.box(0.6, len - 0.6, 0, 0.9, f * FL - 0.1, f * FL + 0.95, C.trim); });
    // the round court: columns round its edge, a pale frame over it
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2; k.cyl(c[0] + (COURT_R - 0.4) * Math.cos(a), c[1] + (COURT_R - 0.4) * Math.sin(a), 0, top, 0.22, 0.22, C.trim, k.lod > 1 ? 12 : 6); }
    if (k.lod) for (const a of [0, Math.PI / 2]) k.frame(c[0], c[1], a * 180 / Math.PI, () => k.box(-COURT_R, COURT_R, -0.15, 0.15, top + 0.3, top + 0.6, C.trim));
  });
  // the amphitheatre: red-tile steps down to the middle
  for (let s = 0; s < 4; s++) k.cyl(c[0], c[1], 0, 0.6 - s * 0.15, COURT_R - s * 1.2, COURT_R - s * 1.2, s % 2 ? C.tile : C.pave, seg);
  // the forecourt: red tile, and the stone gateway with the blue board
  const [g0, g1] = GATE.map(toLocal), notch = [g0, g1, toLocal([-215, -279]), toLocal([-213.7, -256.4])];
  k.flat(notch, 0.04, C.pave);
  const gl = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]);
  k.frame(g0[0], g0[1], Math.atan2(g1[1] - g0[1], g1[0] - g0[0]) * 180 / Math.PI, () => {
    const m = gl / 2;
    for (const [a, bb] of [[0, m - 1.6], [m + 1.6, gl]]) k.box(a, bb, -0.3, 0.3, 0, 2.6, C.granite);
    k.box(m - 2.2, m + 2.2, -0.5, 0.5, 2.6, 3.5, C.granite);                 // the lintel block
    k.box(m - 2.6, m + 2.6, -0.9, 0.9, 3.5, 3.7, C.trim);                    // its concrete cap
    k.frame(0, 0.5, 0, () => board(k, m, 2.8, 3.0, C, C.sign));              // facing out (west)
  });
  if (!k.study && k.lod) for (let i = 0; i < 5; i++) { const p = toLocal([-232 + i * 0.2, -262 - i * 2.6]); k.box(p[0] - 0.9, p[0] + 0.9, p[1] - 0.05, p[1] + 0.05, 0.5, 1.0, C.rail); }   // cycles by the gate
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp, notch], [], C, { seed: 71 });
}

export default { basis: 'pictures', id: R.id, name: 'Rohini (LR-Block)', origin: R.origin, deg: 0, build };
