// Entrepreneurship Centre, SID (OSM w37974511), west of High Voltage Engineering.
// The aerial (looked at, not traced) matches the OSM outline: a block with terracotta roof
// terraces round a higher middle part with tan roofs and a small white roof on it. Four
// storeys from OSM levels: read here as three under the terraces and a fourth on the middle
// part (a guess). No photo of its faces was found: pale walls and the window bays are assumed.
// Not in the map yet: models.html?m=entrepreneur.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w37974511', origin: [508.3, -775.5] };
const MID = [[501, -767], [519, -766], [520, -780], [502, -781]];
const WHITE = [[502, -768], [507, -768], [507, -771], [502, -771]];

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { floors: 3, fl: 3.6, wall: 'modern', parapet: 'trim', roof: 'tile', door: [509, -787] });
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: MID, floors: 4, fl: 3.6, wall: 'modern', parapet: 'trim', roof: 'flatRoof' });
  k.flat(WHITE.map(toLocal), top + 0.26, C.whiteRoof);
}

export default { basis: 'aerial', id: V.id, name: 'Entrepreneurship Centre, SID', origin: V.origin, deg: 0, build };
