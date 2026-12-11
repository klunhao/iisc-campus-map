// State Bank of India (OSM w1293934498). The aerial (looked at, not traced) shows the outline
// almost wholly under trees, with bits of a grey roof in its east half and a pale wall or path
// along the east side. The outline, a plain 20 x 12.5 m box, is kept. One storey (the map's
// estimate, a guess), cream walls and a flat concrete roof are assumed.
// Not in the map yet: models.html?m=sbi.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.8, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [-112, -281], frame: [-144, -299, -100, -262], seed: 329 }); };

export default { basis: 'aerial', id: 'w1293934498', name: 'State Bank of India', origin: [-122.2, -280.79], deg: 0, build };
