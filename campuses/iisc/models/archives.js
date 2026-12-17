// Archives and Publication Cell (OSM w50280507), east of the Faculty Club.
// The aerial (looked at, not traced, good to about 3 m) shows flat terracotta roofs round a
// narrow lawn court; the OSM box matches the roof's outer edge and is kept, the court is added
// from the aerial. No photo of its faces was found: cream walls, two storeys (a guess; the
// map's 8.4 m is an estimate), the window bays and the door on the west side (where the paths
// lead) are assumed.
// Not in the map yet: models.html?m=archives.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const A = { id: 'w50280507', origin: [-61.2, -161.9] };
const FRAME = [-92, -196, -32, -130];
const COURT = [[-63.5, -166], [-57, -166], [-57, -150], [-63.5, -150]];

function build(k, C0, b, toLocal) {
  const { C, holes } = plainHostel(k, C0, b, toLocal, { ring: b.footprint, holes: [COURT], floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', door: [-73, -161], frame: FRAME, seed: 223, open: [[-82, -160, 12]] });
  for (const h of holes) k.flat(h, 0.06, C.lawn);
}

export default { basis: 'aerial', id: A.id, name: 'Archives and Publication Cell', origin: A.origin, deg: 0, build };
