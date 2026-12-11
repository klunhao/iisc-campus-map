// CeNSE Seminar Hall (OSM w1305179040), north of CeNSE.
// The aerial (looked at, not traced, good to about 3 m) shows one flat tan roof filling the
// east half of the OSM outline, the rest being forecourt: the plan here is that half.
// One tall storey, cream walls and the door on the forecourt side are assumed.
// Not in the map yet: models.html?m=censehall.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const RING = [[-74, 386], [-59, 378], [-70, 361], [-85, 369]];
const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { ring: RING, floors: 1, fl: 5.5, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [-80, 378], frame: [-108, 346, -42, 404], seed: 239, open: [[-88, 382, 10]] }); };

export default { basis: 'aerial', id: 'w1305179040', name: 'CeNSE Seminar Hall', origin: [-73.5, 375.2], deg: 0, build };
