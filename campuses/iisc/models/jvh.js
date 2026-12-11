// Jawahar Visitors House (OSM w346876258), by the sports grounds. Evidence in ref/models.md.
// The OSM outline is a loose box; the plan here is redrawn from the aerial (looked at, not
// traced, good to about 3 m): a stepped block of flat tan roofs with pale parapets round two
// small courts, and a narrow wing running south. No photo of its faces was found: cream
// walls, two storeys and the window bays are assumed.
// Not in the map yet: models.html?m=jvh.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w346876258', origin: [-668, -458] };
const FRAME = [-712, -500, -624, -414];
const RING = [[-686, -430], [-650, -430], [-650, -441], [-646, -441], [-646, -460], [-655, -460], [-655, -476], [-661, -476], [-661, -462], [-682, -462], [-682, -455], [-686, -455]];
const COURTS = [[[-676, -450], [-669, -450], [-669, -444], [-676, -444]], [[-659, -459], [-653, -459], [-653, -451], [-659, -451]]];

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { ring: RING, holes: COURTS, floors: 2, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [-668, -430], frame: FRAME, seed: 173, open: [[-640, -450, 14]] }); };

export default { basis: 'aerial', id: V.id, name: 'Jawahar Visitors House', origin: V.origin, deg: 0, build };
