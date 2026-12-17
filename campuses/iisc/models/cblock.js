// C Block (OSM r17743522): a hostel of narrow wings round three courts, east of BPCL Hostel.
// The aerial (looked at, not traced) agrees with the OSM outline and its three courts: pale
// (near white) flat roofs with parapets, solar panels on the east wing and the south-west wing.
// Three storeys from OSM height (10 m). White walls and the window bays are assumed.
// Not in the map yet: models.html?m=cblock.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const B = { id: 'r17743522', origin: [-135.75, -391.78] };
const FRAME = [-176, -424, -98, -364];

function build(k, C0, b, toLocal) {
  const r = plainHostel(k, C0, b, toLocal, { floors: 3, wall: 'modern', parapet: 'trim', roof: 'whiteRoof', pitch: 3.6, door: [-136, -409], frame: FRAME, seed: 303 });
  solar(k, r.fp, r.holes, r.top, r.C.solar);
}

export default { basis: 'aerial', id: B.id, name: 'C Block', origin: B.origin, deg: 0, build };
