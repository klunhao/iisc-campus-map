// Centre for Earth Sciences (OSM w50531779).
// The OSM outline is a plain box a few metres south-west of the roof; the plan here is redrawn
// from the aerial (looked at, not traced, good to about 3 m): a range of flat terracotta
// roofs with pale parapets round a lawn court, with a step in the north-west corner. No photo
// of its faces was found: cream walls, two storeys (a guess: the map height is an estimate)
// and the window bays are assumed.
// Not in the map yet: models.html?m=ceas.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w50531779', origin: [415, -278.2] };
const FRAME = [390, -300, 448, -250];
const RING = [[408, -262], [434, -262], [434, -285], [404, -285], [404, -271], [408, -271]];
const COURT = [[412, -281], [427, -281], [427, -270], [412, -270]];

function build(k, C0, b, toLocal) {
  const { C } = plainHostel(k, C0, b, toLocal, { ring: RING, holes: [COURT], floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', door: [419, -262], frame: FRAME, seed: 239 });
  k.flat(COURT.map(toLocal), 0.06, C.lawn);
}

export default { basis: 'aerial', id: P.id, name: 'Centre for Earth Sciences', origin: P.origin, deg: 0, build };
