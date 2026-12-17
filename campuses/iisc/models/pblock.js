// P Block (OSM w700516079), at the west edge of the campus.
// The aerial (looked at, not traced) shows it almost wholly under trees: a few pieces of flat
// tan roof with pale parapets where the outline's middle and south parts are. The OSM outline
// (a zigzag chain of small blocks) is kept. No photo of its faces was found: cream walls, three
// storeys (a guess; the map's 10.1 m is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=pblock.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w700516079', origin: [-708.8, -430.6] };
const FRAME = [-736, -468, -682, -392];

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 3, wall: 'cream', parapet: 'trim', roof: 'flatRoof', frame: FRAME, seed: 233 }); };

export default { basis: 'aerial', id: P.id, name: 'P Block', origin: P.origin, deg: 0, build };
