// Soil Mechanics Laboratory (OSM w37974753).
// Trees hide the north half on the aerial (looked at, not traced); the south half shows flat
// terracotta-tiled roofs that sit inside the OSM outline, so the outline is used as it is. No
// photo of its faces was found: cream walls, two storeys (a guess: the map height is an
// estimate) and the window bays are assumed, and so is the whole north half.
// Not in the map yet: models.html?m=soillab.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37974753', origin: [454.1, -548.8] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', door: [460, -575] }); };

export default { basis: 'aerial', id: P.id, name: 'Soil Mechanics Laboratory', origin: P.origin, deg: 0, build };
