// Old Center for Ecological Sciences Building (OSM w103512894).
// Trees hide the east two thirds on the aerial (looked at, not traced); the west end shows
// terracotta roofs inside the OSM outline, so the outline is used as it is. No photo of its
// faces was found: cream walls, a flat tiled roof, two storeys (a guess: the map height is an
// estimate) and the window bays are assumed, and so is everything east of the visible roofs.
// Not in the map yet: models.html?m=oldces.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w103512894', origin: [546.7, -435.6] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile' }); };

export default { basis: 'aerial', id: P.id, name: 'Old Center for Ecological Sciences Building', origin: P.origin, deg: 0, build };
