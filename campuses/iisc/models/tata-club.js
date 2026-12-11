// Tata Memorial Club (OSM w346811794). The OSM outline is a box lying about 4 m west of the
// roof; the plan here is redrawn from the aerial (looked at, not traced, good to about 3 m): a
// long hall running north-south under a pitched terracotta tile roof, and a small tiled wing
// off its south-west corner (a second small tiled roof further south-west is left out). One
// tall storey is a guess (the map's two is an estimate). Cream walls and the window bays are
// assumed.
// Not in the map yet: models.html?m=tata-club.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, gableWing, wood } from './parts.js';

const T = { id: 'w346811794', origin: [-74.12, -309.92] };
const FRAME = [-98, -338, -52, -284];
const HALL = [-77, -319, -66, -298], WING = [-84, -325, -77, -318];   // x0 y0 x1 y1

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), o = { floors: 1, fl: 4.2, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame };
  const box = ([x0, y0, x1, y1]) => [...toLocal([x0, y0]), ...toLocal([x1, y1])];
  gableWing(k, box(HALL), o);
  gableWing(k, box(WING), { ...o, fl: 3.4, hip: true });
  const h = box(HALL), w = box(WING);
  wood(k, box(FRAME), [[[w[0], w[1]], [h[2], w[1]], [h[2], h[3]], [w[0], h[3]]]], [], C, { seed: 353 });
}

export default { basis: 'aerial', id: T.id, name: 'Tata Memorial Club', origin: T.origin, deg: 0, build };
