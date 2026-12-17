// Post Doctoral (PD) Block (OSM w346876430), south of Jawahar Visitors House by the sports
// grounds. Evidence in ref/models.md.
// The OSM outline is a loose L twice the size of the building; the plan here is redrawn from the
// aerial (looked at, not traced, good to about 3 m): a main block with a white roof at the north
// and terracotta roofs south of it, and a low wing to the west. No photo of its faces was found:
// cream walls, three storeys (two on the wing) and the window bays are assumed.
// Not in the map yet: models.html?m=pd.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w346876430', origin: [-648, -529] };
const FRAME = [-694, -556, -612, -484];
const MAIN = [[-653, -503], [-636, -503], [-633, -533], [-650, -535]];
const WING = [[-668, -510], [-653, -510], [-653, -520], [-668, -520]];
const WHITE = [-652, -517, -637, -504];             // x0 y0 x1 y1: the white part of the roof

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: MAIN, floors: 3, wall: 'cream', parapet: 'trim', roof: 'tile', door: [-634.5, -518], frame: FRAME, seed: 181 });
  plainHostel(k, C0, b, toLocal, { ring: WING, floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile' });
  const [a0, b0] = toLocal([WHITE[0], WHITE[1]]), [a1, b1] = toLocal([WHITE[2], WHITE[3]]);
  k.box(a0, a1, b0, b1, top + 0.23, top + 0.3, C.whiteRoof);
}

export default { basis: 'aerial', id: P.id, name: 'Post Doctoral (PD) Block', origin: P.origin, deg: 0, build };
