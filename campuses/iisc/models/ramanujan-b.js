// Ramanujan Married Apartments, east block (OSM r10330218, second outline). The aerial (looked
// at, not traced) shows only tree crowns over it. The outline, a plain 16 x 16 m box, is kept.
// Two storeys from OSM levels. Cream walls, a flat terracotta roof (as on the hostels around)
// and the window bays are assumed.
// Not in the map yet: models.html?m=ramanujan-b.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', frame: [-368, -284, -328, -243], seed: 341 }); };

export default { basis: 'placeholder', id: 'r10330218_1', name: 'Ramanujan Married Apartments (east block)', origin: [-347.81, -263.24], deg: 0, build };
