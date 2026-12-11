// R-Block (OSM w365617349), in the woods south of the New Hostel Complex.
// The aerial (looked at, not traced) shows only the north arm: a flat terracotta roof with pale
// parapets and a pergola terrace beside it; the rest of the outline is under trees. The OSM
// outline is kept. No photo of its faces was found: cream walls, three storeys (a guess; the
// map's 10.1 m is an estimate), the flat roof on the hidden arms and the window bays are assumed.
// Not in the map yet: models.html?m=rblock.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const R = { id: 'w365617349', origin: [-469.3, -384.8] };
const FRAME = [-518, -428, -422, -344];

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 3, wall: 'cream', parapet: 'trim', roof: 'tile', frame: FRAME, seed: 229 }); };

export default { basis: 'aerial', id: R.id, name: 'R-Block', origin: R.origin, deg: 0, build };
