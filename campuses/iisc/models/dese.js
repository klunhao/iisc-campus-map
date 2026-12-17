// Department of Electronic Systems Engineering (OSM r9722962).
// The aerial (looked at, not traced) matches the OSM outline and its long narrow court: flat
// terracotta roofs, with solar panels along the east wing and on the north-west roofs. Three
// storeys from the OSM height (10 m). No photo of its faces was found: cream walls and the
// window bays are assumed.
// Not in the map yet: models.html?m=dese.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const P = { id: 'r9722962', origin: [560.5, -251.9] };
const FRAME = [528, -310, 594, -198];
// x0 y0 x1 y1, padded: solar() keeps 2.2 m off the edge
const PANELS = [[570.5, -234, 581.5, -212], [570.5, -283, 581.5, -246], [545, -239, 558, -221], [540.5, -261, 559, -238]];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 3, wall: 'cream', parapet: 'trim', roof: 'tile', door: [580, -239], frame: FRAME, seed: 241, open: [[590, -239, 14]] });
  for (const [x0, y0, x1, y1] of PANELS) solar(k, [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(toLocal), [], top, C.solar);
}

export default { basis: 'aerial', id: P.id, name: 'Department of Electronic Systems Engineering', origin: P.origin, deg: 0, build };
