// Chemical Engineering (OSM w37947760).
// The OSM outline is a loose box; the plan here is redrawn from the aerial (looked at, not
// traced, good to about 3 m): a square range under a dark grey flat roof round a lawn court
// with palms, and two short wings to the east, half under trees. No photo of its faces was
// found: grey granite walls (as on the older departments), two tall storeys (a guess: the map
// height is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=chemeng.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37947760', origin: [441.4, -434.8] };
const RING = [[417, -410], [446, -410], [446, -419], [457, -419], [457, -433], [446, -433], [446, -442], [462, -442], [462, -450], [446, -450], [446, -453], [417, -453]];
const COURT = [[421, -432.5], [444, -432.5], [444, -421], [421, -421]];

function build(k, C0, b, toLocal) {
  const { C } = plainHostel(k, C0, b, toLocal, { ring: RING, holes: [COURT], floors: 2, fl: 4, wall: 'granite', parapet: 'granite', roof: 'shutter', door: [416, -432], pitch: 3.6 });
  k.flat(COURT.map(toLocal), 0.06, C.lawn);
}

export default { basis: 'aerial', id: P.id, name: 'Chemical Engineering', origin: P.origin, deg: 0, build };
