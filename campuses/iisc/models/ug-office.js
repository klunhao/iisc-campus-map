// Undergraduate Office (OSM w37976779). The aerial (looked at, not traced) shows a pale flat
// concrete roof over the east half of the outline with a strip of terracotta near its east
// edge; the west half is under trees. The outline is kept. Two storeys is a guess (the map's
// three is an estimate; the trees stand above the roof). Cream walls and window bays assumed.
// Not in the map yet: models.html?m=ug-office.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'concrete', frame: [-88, -610, -14, -556], seed: 313 }); };

export default { basis: 'aerial', id: 'w37976779', name: 'Undergraduate Office', origin: [-49.84, -582.23], deg: 0, build };
