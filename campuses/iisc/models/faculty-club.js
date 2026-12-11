// Faculty Club (OSM w50280546).
// The aerial (looked at, not traced, good to about 3 m) shows the building mostly under trees:
// flat concrete roofs at the south, along the west side and at the north-east corner, round a
// big court full of trees. The OSM outline is kept and the court is added from the aerial (its
// north and east sides are hidden, so its size is a guess). No photo of its faces was found:
// cream walls, two storeys (a guess; the map's 7.8 m is an estimate), the window bays and the
// door on the east side (towards the road) are assumed.
// Not in the map yet: models.html?m=faculty-club.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, tree } from './parts.js';

const F = { id: 'w50280546', origin: [-125.5, -161.4] };
const FRAME = [-168, -202, -88, -122];
const COURT = [[-136, -168], [-112, -168], [-112, -151], [-136, -151]];

function build(k, C0, b, toLocal) {
  const { C, holes } = plainHostel(k, C0, b, toLocal, { ring: b.footprint, holes: [COURT], floors: 2, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [-104.5, -160], frame: FRAME, seed: 227, open: [[-96, -160, 10]] });
  for (const h of holes) k.flat(h, 0.06, C.lawn);
  const t = [[-130, -156], [-119, -162], [-124, -155]];
  t.forEach((p, i) => { const [u, v] = toLocal(p); tree(k, u, v, 0.9 + 0.15 * i, C, i); });
}

export default { basis: 'aerial', id: F.id, name: 'Faculty Club', origin: F.origin, deg: 0, build };
