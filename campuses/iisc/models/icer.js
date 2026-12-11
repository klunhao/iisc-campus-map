// Interdisciplinary Centre for Energy Research (ICER, OSM w398078184), north of CPDM.
// The aerial (looked at, not traced) roughly matches the OSM outline: a west wing with
// terracotta roofs, a middle part that is a roof deck and yard full of plant (tanks, pipes,
// small sheds), and an east wing with a pale roof. No photo of its faces was found: cream
// walls, two storeys (a guess from the shadows; the map's 12.2 m is an estimate), and the plant
// drawn as a few plain boxes are assumed.
// Not in the map yet: models.html?m=icer.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w398078184', origin: [311.3, -600] };
const PALE = [[335.5, -589.5], [345, -590], [343.5, -618], [334, -617.5]];
const PLANT = [[312, -604, 3, 2.4], [318, -607, 2, 3.2], [322, -602, 4, 2], [309, -611, 2.5, 2.8], [321, -592, 4, 2.2]];   // x, y, size, height

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile' });
  k.flat(PALE.map(toLocal), top + 0.26, C.whiteRoof);
  if (k.lod) for (const [x, y, s, h] of PLANT) { const [u, v] = toLocal([x, y]); k.box(u - s / 2, u + s / 2, v - s / 2, v + s / 2, top + 0.22, top + 0.22 + h, C.concrete); }
}

export default { basis: 'aerial', id: V.id, name: 'Interdisciplinary Centre for Energy Research', origin: V.origin, deg: 0, build };
