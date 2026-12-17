// Advanced Facility for Microscopy and Microanalysis (OSM w705794437). The OSM outline is a
// zigzag that covers mostly trees and cuts through the roof; the plan here is redrawn from the
// aerial (looked at, not traced, good to about 3 m): one wing about 20 x 11 m under a pitched
// Mangalore-tile roof, lying north-west to south-east, with a flat tan-roofed annexe on its
// north-west end. Two more small tiled roofs show through the trees to the south and are left
// out. Walls cannot be seen: cream plaster and one tall storey (a guess; the map's 8.4 m is
// an estimate) are assumed.
// Not in the map yet: models.html?m=afmm.
// Local frame: world-aligned (u east, v north), origin at the building centroid; the wing is
// built in a turned sub-frame (u along the ridge).
import { hostelColours, gableWing, shell, windows, wood } from './parts.js';

const CORNER = [289.7, -261.8], DEG = -48, LEN = 20, WID = 11, SEED = 561;   // the wing's west corner, its ridge bearing, its size
const FRAME = [268, -296, 328, -244];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), [ou, ov] = toLocal(CORNER), a = DEG * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  const out = ([u, v]) => [ou + u * cs - v * sn, ov + u * sn + v * cs];           // sub-frame -> local
  const o = { wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame };
  k.frame(ou, ov, DEG, () => {
    k.box(-7.4, LEN + 0.4, -0.4, WID + 0.4, 0, 0.3, C.granite);
    gableWing(k, [0, 0, LEN, WID], { ...o, floors: 1, fl: 4.2, h0: 0.3 });
    const annexe = [[-7, 0.5], [0, 0.5], [0, 7.5], [-7, 7.5]], s = { ...o, floors: 1, fl: 3.4, roof: C.flatRoof, parapet: C.trim };
    k.lift(0.3, () => { shell(k, annexe, [], s); windows(k, annexe, { ...s, skip: (i) => i === 1 }); });
  });
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [[[-1, -8], [LEN + 1, -8], [LEN + 1, WID + 1], [-8, WID + 1], [-8, -1]].map(out)], [], C, { seed: SEED });
}

export default { basis: 'aerial', id: 'w705794437', name: 'Advanced Facility for Microscopy and Microanalysis', origin: [296.7,-277], deg: 0, build };
