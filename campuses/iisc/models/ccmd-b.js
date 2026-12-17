// Centre for Campus Management and Development, south block (OSM r9675592, second outline). The
// aerial (looked at, not traced) agrees with the OSM outline to about 3 m: a block with a white
// flat roof at the west end, and at the east end terracotta roofs (flat tan and tile strips,
// one small hipped tile roof); trees cover the middle. Modelled as the outline under a flat
// terracotta roof with the white part marked. Two storeys is a guess (the map's three is an
// estimate; the trees stand above the roof). Cream walls and the window bays are assumed.
// Not in the map yet: models.html?m=ccmd-b.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const D = { id: 'r9675592_1', origin: [-30.88, -665.51] };
const FRAME = [-70, -692, 10, -642];
const WHITE = [-55.8, -677, -41, -657];             // x0 y0 x1 y1: the white part of the roof

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', door: [-30, -653.5], frame: FRAME, seed: 359 });
  const [a0, b0] = toLocal([WHITE[0], WHITE[1]]), [a1, b1] = toLocal([WHITE[2], WHITE[3]]);
  k.box(a0, a1, b0, b1, top + 0.23, top + 0.3, C.whiteRoof);
}

export default { basis: 'aerial', id: D.id, name: 'Centre for Campus Management and Development (south block)', origin: D.origin, deg: 0, build };
