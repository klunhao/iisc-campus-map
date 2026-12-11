// Centre for Scientific and Industrial Consultancy (CSIC, OSM w37974425); the 2019 map draws
// the auditorium on this block. The aerial (looked at, not traced) matches the OSM outline: a
// west block with a flat grey roof and plant on it, and a wide hall on the east under a grey
// ribbed sheet roof (read as the auditorium, a low pitch with the ridge east-west). No photo of
// its faces was found: cream walls, three storeys on the west block (the map's estimate, a
// guess), the hall's 8 m walls and the window bays are assumed.
// Not in the map yet: models.html?m=csic.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, bounds } from './parts.js';

const V = { id: 'w37974425', origin: [401.4, -781.1] };
const WEST = [[380, -762], [395, -762], [395, -771], [397, -771], [397, -797], [382, -798]];
const HALL = [[397, -771], [427, -770], [427, -792], [397, -793]];

function build(k, C0, b, toLocal) {
  const { C } = plainHostel(k, C0, b, toLocal, { ring: WEST, floors: 3, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [380.5, -780] });
  const hall = HALL.map(toLocal), [u0, v0, u1, v1] = bounds(hall);
  k.prism(hall, 0, 8, C.cream);
  k.prism(hall, 0, 0.3, C.granite);
  if (k.lod) k.edges(hall, (len) => { if (len > 25) for (let u = 3; u < len - 2; u += 4) k.box(u - 0.6, u + 0.6, -0.02, 0.05, 4.5, 6.5, C.glass); });
  k.roof(u0, u1, v0 + 0.3, v1 - 0.3, 8, 9.8, 'u', C.shutter, { gable: C.cream, over: 0.6 });
}

export default { basis: 'aerial', id: V.id, name: 'Centre for Scientific and Industrial Consultancy (CSIC)', origin: V.origin, deg: 0, build };
