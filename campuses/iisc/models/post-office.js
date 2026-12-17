// Science Institute Post Office (OSM w1293934507), in the south-west.
// The aerial (looked at, not traced) shows almost nothing: the building is under trees, with
// only a patch of tan roof showing in the middle of the OSM outline. The outline is a plausible
// small block, so it is used as it is. One storey from OSM levels. No photo of its faces was
// found: cream walls, the flat roof and the window bays are assumed, and no doorway is drawn
// because its side is not known.
// Not in the map yet: models.html?m=post-office.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w1293934507', origin: [100.9, -764.2] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'flatRoof' }); };

export default { basis: 'aerial', id: V.id, name: 'Science Institute Post Office', origin: V.origin, deg: 0, build };
