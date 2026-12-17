// Civil Engineering (OSM w37976012).
// The OSM outline is a rough stepped shape that sits north-west of the roofs; the plan here is
// redrawn from the aerial (looked at, not traced, good to about 3 m): a long east-west range
// under a dark grey roof, a taller middle block with a flat tan roof, and a low wing to the
// south. Whether the dark roof is pitched cannot be told from above; it is drawn flat. No photo
// of its faces was found: grey granite walls (as on the older departments), two tall storeys
// with three on the middle block (guesses: the map height is an estimate) and the window bays
// are assumed.
// Not in the map yet: models.html?m=civil.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37976012', origin: [476.8, -590.6] };
const RANGE = [[461, -588], [509, -588], [509, -598], [461, -598]];
const MIDDLE = [[473.5, -590], [487, -590], [487, -599], [473.5, -599]];
const SOUTH = [[476, -599], [495, -599], [495, -604], [476, -604]];

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { ring: RANGE, floors: 2, fl: 4, wall: 'granite', parapet: 'granite', roof: 'shutter', pitch: 3.6 });
  plainHostel(k, C0, b, toLocal, { ring: MIDDLE, floors: 3, fl: 4, wall: 'granite', parapet: 'trim', roof: 'flatRoof', pitch: 3.6 });
  plainHostel(k, C0, b, toLocal, { ring: SOUTH, floors: 1, fl: 4, wall: 'granite', parapet: 'granite', roof: 'shutter', pitch: 3.6 });
}

export default { basis: 'aerial', id: P.id, name: 'Civil Engineering', origin: P.origin, deg: 0, build };
