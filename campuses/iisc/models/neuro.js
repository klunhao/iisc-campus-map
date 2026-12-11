// Centre for Neuroscience (OSM w37948000), west of Janata Bazaar. Evidence in ref/models.md.
// The OSM outline is a loose box; the plan here is redrawn from the aerial (looked at, not
// traced, good to about 3 m): white-roofed blocks on the west and east joined along the north
// and south round a court of trees, and an older wing with terracotta roofs at the north-west.
// No photo of its faces was found: pale walls, three storeys (two on the old wing) and the window
// bands are assumed.
// Not in the map yet: models.html?m=neuro.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, tree } from './parts.js';

const N = { id: 'w37948000', origin: [41, 334] };
const FRAME = [-8, 296, 92, 376];
const MAIN = [[20, 327], [48, 327], [48, 312], [70, 312], [70, 345], [46, 345], [46, 353], [24, 353], [24, 345], [20, 345]];
const COURT = [[50, 324], [60, 324], [60, 343], [50, 343]];
const OLD = [[7, 349], [24, 349], [24, 361], [7, 361]];

function build(k, C0, b, toLocal) {
  const { C } = plainHostel(k, C0, b, toLocal, { ring: MAIN, holes: [COURT], floors: 3, fl: 3.6, wall: 'modern', parapet: 'trim', roof: 'whiteRoof', door: [59, 312], frame: FRAME, seed: 191, pitch: 3.0 });
  plainHostel(k, C0, b, toLocal, { ring: OLD, floors: 2, wall: 'cream', roof: 'tile' });
  const [u, v] = toLocal([55, 334]); tree(k, u, v - 3, 0.7, C, 1); tree(k, u + 1, v + 4, 0.6, C, 2);
}

export default { id: N.id, name: 'Centre for Neuroscience', origin: N.origin, deg: 0, build };
