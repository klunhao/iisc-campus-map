// Solid State and Structural Chemistry Unit (OSM w37975039).
// Trees hide the west two thirds on the aerial (looked at, not traced); the east side shows a
// flat concrete roof that fits the OSM outline (and runs a few metres past it to the south),
// so the outline is used as it is. No photo of its faces was found: cream walls, two storeys
// (a guess: the map height is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=sscu.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37975039', origin: [417.8, -486.8] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'concrete' }); };

export default { basis: 'aerial', id: P.id, name: 'Solid State and Structural Chemistry Unit', origin: P.origin, deg: 0, build };
