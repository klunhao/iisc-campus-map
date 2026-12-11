// Shopping Plaza (OSM oa0e01e4d55), east of Janata Bazaar.
// The aerial (looked at, not traced) matches the outline: a square flat tan roof with a long
// skylight down the middle, trees over the south side.
// One storey, cream walls and the shop fronts are assumed.
// Not in the map yet: models.html?m=plaza.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.8, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [110, 409], frame: [78, 388, 142, 452], seed: 257, pitch: 4 });
  const [u0, v0] = toLocal([108, 415]), [u1, v1] = toLocal([113, 429]);
  k.roof(u0, u1, v0, v1, top + 0.2, top + 1.4, 'v', C.glass, { over: 0.1, gable: C.trim });
}

export default { basis: 'aerial', id: 'oa0e01e4d55', name: 'Shopping Plaza', origin: [110.1, 420.8], deg: 0, build };
