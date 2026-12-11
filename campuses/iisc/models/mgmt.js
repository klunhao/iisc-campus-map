// Department of Management Studies (OSM w37974426), north of CSIC.
// The aerial (looked at, not traced) matches the OSM outline: one long east-west block with a
// flat tan roof inside a pale parapet and a small piece stepping out at the south-west; trees
// cover its west end. No photo of its faces was found: cream walls, two storeys (the map's
// estimate, a guess) and the window bays are assumed.
// Not in the map yet: models.html?m=mgmt.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w37974426', origin: [431.2, -758.4] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [438, -762] }); };

export default { basis: 'aerial', id: V.id, name: 'Department of Management Studies', origin: V.origin, deg: 0, build };
