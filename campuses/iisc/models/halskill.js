// HAL-IISc Skill Development Center (OSM w700366979). The aerial (looked at, not traced, good
// to about 3 m) shows one long wing under a hipped Mangalore-tile roof, lying north-west to
// south-east along the north-east edge of the OSM outline, with two small tiled gables on its
// south-west side; the outline's south-west leg is a yard and trees, with no roof seen. The
// plan here is that wing only. Walls cannot be seen: cream plaster and one tall storey (a
// guess; the map's 8.4 m is an estimate) are assumed.
// Not in the map yet: models.html?m=halskill.
// Local frame: world-aligned (u east, v north), origin at the building centroid; the wing is
// built in a turned sub-frame (u along the ridge).
import { hostelColours, gableWing, shell, windows, wood } from './parts.js';

const CORNER = [289.2, -173.3], DEG = -45, LEN = 34.6, WID = 10.5, SEED = 551;   // the wing's west corner, its ridge bearing, its size
const FRAME = [270, -214, 334, -156];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), [ou, ov] = toLocal(CORNER), a = DEG * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  const out = ([u, v]) => [ou + u * cs - v * sn, ov + u * sn + v * cs];           // sub-frame -> local
  const o = { wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame };
  k.frame(ou, ov, DEG, () => {
    k.box(-0.4, LEN + 0.4, -0.4, WID + 0.4, 0, 0.3, C.granite);
    gableWing(k, [0, 0, LEN, WID], { ...o, floors: 1, fl: 4.2, h0: 0.3, hip: true });
    for (const u of [3, 16]) gableWing(k, [u, -6.5, u + 6, 0], { ...o, floors: 1, fl: 3.4, h0: 0.3 });
  });
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [[[-1, -8], [LEN + 1, -8], [LEN + 1, WID + 1], [-8, WID + 1], [-8, -1]].map(out)], [], C, { seed: SEED });
}

export default { basis: 'aerial', id: 'w700366979', name: 'HAL-IISc Skill Development Center', origin: [301,-188.7], deg: 0, build };
