// Aryabhatta Hostel, the east block (OSM w1391861757): the short slab at the east end of the
// Aryabhatta row, beside the married apartments.
// The aerial (looked at, not traced) matches the OSM outline: a flat pale roof with a few roof
// structures (stair heads, tanks) and some solar panels at the west end. Four storeys is a
// guess from its shadow and the map's estimate of 13.2 m. No photo of its faces was found:
// off-white walls, a grey ground floor, the window bays and the door on the south side (where
// the steps are on the aerial) are assumed.
// Not in the map yet: models.html?m=aryabhatta-east.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const E = { id: 'w1391861757', origin: [-516.3, -220.5] };
const HEADS = [[-524, -219.5, 3], [-512, -221, 2.5], [-504, -222.5, 2.5]];     // x, y, half size: roof structures on the aerial

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 4, wall: 'modern', base: 'concrete', small: false, parapet: 'trim', roof: 'whiteRoof', pitch: 3.6, door: [-515, -228] });
  for (const [x, y, r] of HEADS) { const [u, v] = toLocal([x, y]); k.box(u - r, u + r, v - r * 0.7, v + r * 0.7, top, top + 2.6, C.modern); k.box(u - r - 0.1, u + r + 0.1, v - r * 0.7 - 0.1, v + r * 0.7 + 0.1, top + 2.6, top + 2.8, C.trim); }
}

export default { basis: 'aerial', id: E.id, name: 'Aryabhatta Hostel (east block)', origin: E.origin, deg: 0, build };
