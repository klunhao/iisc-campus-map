// Primate Research Laboratory (OSM w116902548).
// The aerial (looked at, not traced) shows a pale flat roof over the north-east of the OSM
// outline and trees over the rest; the outline is used as it is. No photo of its faces was
// found: cream walls, two storeys (a guess: the map height is an estimate) and the window
// bays are assumed.
// Not in the map yet: models.html?m=primate.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w116902548', origin: [698.7, -313.1] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'concrete' }); };

export default { basis: 'aerial', id: P.id, name: 'Primate Research Laboratory', origin: P.origin, deg: 0, build };
