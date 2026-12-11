// Ramanujan Married Apartments, west block (OSM r10330218, first outline). The aerial (looked
// at, not traced) shows only tree crowns over it. The outline, a plain 19 x 15 m box, is kept.
// Two storeys from OSM levels. Cream walls, a flat terracotta roof (as on the hostels around)
// and the window bays are assumed.
// Not in the map yet: models.html?m=ramanujan-a.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', frame: [-397, -284, -354, -244], seed: 337 }); };

export default { basis: 'placeholder', id: 'r10330218', name: 'Ramanujan Married Apartments (west block)', origin: [-375.23, -263.74], deg: 0, build };
