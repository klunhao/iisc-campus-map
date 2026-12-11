// Student Council Office (OSM w346811787). The aerial (looked at, not traced) shows a
// terracotta tiled roof at the north end of the outline and tree canopy over the rest; the
// OSM outline (a 13 x 25 m rectangle, plausible) is used. One wing under a pitched tile roof
// along the outline: cream walls and one tall storey are assumed (the map's 7.8 m is an
// estimate).
// Not in the map yet: models.html?m=sco.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, gableWing, wood, bounds } from './parts.js';

const FRAME = [34, -342, 74, -292];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), fp = b.footprint.map(toLocal), [u0, v0, u1, v1] = bounds(fp).map((v, i) => v + (i < 2 ? 0.4 : -0.4));
  k.box(u0 - 0.4, u1 + 0.4, v0 - 0.4, v1 + 0.4, 0, 0.3, C.granite);
  gableWing(k, [u0, v0, u1, v1], { floors: 1, fl: 4, h0: 0.3, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame });
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [], C, { seed: 531 });
}

export default { basis: 'aerial', id: 'w346811787', name: 'Student Council Office', origin: [53.5, -316.6], deg: 0, build };
