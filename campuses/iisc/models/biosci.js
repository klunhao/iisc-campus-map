// Division of Biological Sciences (OSM w398078191), the largest building in the north-west.
// Evidence in ref/models.md.
// The aerial (looked at, not traced) matches the OSM outline loosely (to about 5 m): a cluster
// of joined blocks with flat tan roofs, solar panels on most, a white-roofed part at the north,
// and square light wells, five of which are cut here where the aerial shows them.
// No photo of its faces was found: four storeys, cream walls and the window bays are assumed.
// Not in the map yet: models.html?m=biosci.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const FRAME = [-300, 210, -110, 405];
const sq = ([x, y, r]) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
const WELLS = [[-218, 322, 5], [-250, 298, 4], [-213, 257, 4], [-162, 300, 3.5], [-150, 287, 3.5]].map(sq);
const PANELS = [[-246, 302, -222, 318], [-232, 262, -206, 282], [-178, 296, -168, 312], [-146, 292, -138, 310], [-178, 272, -150, 282]];
const WHITE = [-228, 356, -206, 372];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { holes: WELLS, floors: 4, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [-170, 330], frame: FRAME, seed: 229 });
  const slab = (r, h, col) => { const [u0, v0] = toLocal([r[0], r[1]]), [u1, v1] = toLocal([r[2], r[3]]); k.box(u0, u1, v0, v1, top + 0.23, top + h, col); };
  slab(WHITE, 0.3, C.whiteRoof);
  if (k.lod) for (const p of PANELS) slab(p, 0.5, C.solar);
}

export default { id: 'w398078191', name: 'Division of Biological Sciences', origin: [-202.4, 304.5], deg: 0, build };
