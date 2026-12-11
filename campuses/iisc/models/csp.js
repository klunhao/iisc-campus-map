// Centre for Society and Policy (OSM w696136969). The OSM outline is a solid block lying 2 to
// 8 m off; the plan here is redrawn from the aerial (looked at, not traced, good to about 3 m):
// two wings running north with a narrow court of trees between them, open to the north, joined
// by a bar at the south with a block stepping out to the south-east. Pale flat roofs covered in
// solar panels. No photo of its faces was found: three storeys (the map's estimate, a guess),
// pale modern walls and the window bays are assumed.
// Not in the map yet: models.html?m=csp.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const S = { id: 'w696136969', origin: [-152.04, -590.4] };
const FRAME = [-188, -636, -112, -546];
const RING = [[-173, -612], [-142, -612], [-142, -621], [-125, -621], [-125, -601], [-139, -601], [-139, -559], [-152, -559], [-152, -600], [-160, -600], [-160, -560], [-173, -560]];

function build(k, C0, b, toLocal) {
  const r = plainHostel(k, C0, b, toLocal, { ring: RING, floors: 3, fl: 3.6, wall: 'modern', parapet: 'trim', roof: 'whiteRoof', pitch: 3.6, door: [-125, -611], frame: FRAME, seed: 305, open: [[-156, -575, 6]] });
  solar(k, r.fp, r.holes, r.top, r.C.solar);
}

export default { basis: 'aerial', id: S.id, name: 'Centre for Society and Policy', origin: S.origin, deg: 0, build };
