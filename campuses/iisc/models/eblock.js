// E-Block (OSM w696136968): one straight bar about 102 x 14 m. The aerial (looked at, not
// traced) matches the outline: a flat terracotta roof with pale parapets, one grey patch near
// the east end, trees close on the south. Two storeys from OSM levels. Cream walls (as on the
// other lettered hostel blocks) and the window bays are assumed.
// Not in the map yet: models.html?m=eblock.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', door: [-79, -528], frame: [-142, -560, -16, -518], seed: 323 }); };

export default { id: 'w696136968', name: 'E-Block', origin: [-79.22, -538.04], deg: 0, build };
