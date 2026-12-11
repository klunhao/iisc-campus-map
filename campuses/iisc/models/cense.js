// Centre for Nano Science and Engineering, CeNSE (OSM w398078187). Evidence in ref/models.md.
// The aerial (looked at, not traced) matches the OSM outline: two blocks set at an angle with
// white roofs, the roofs crowded with plant and ducts (the clean rooms).
// No photo of its faces was found: four storeys are from OSM levels; pale walls and the window
// bays are assumed.
// Not in the map yet: models.html?m=cense.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const FRAME = [-130, 275, 0, 400];
const PLANT = [[-98, 326, 5, 3], [-84, 318, 4, 2.4], [-44, 352, 6, 2.6], [-36, 340, 4, 3.2], [-50, 330, 5, 2.2], [-28, 332, 3, 2.6]];   // x, y, half size, height

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 4, fl: 3.6, wall: 'modern', parapet: 'trim', roof: 'whiteRoof', door: [-56, 318], frame: FRAME, seed: 233, pitch: 3.0 });
  for (const [x, y, r, h] of PLANT) { const [u, v] = toLocal([x, y]); k.box(u - r, u + r, v - r * 0.7, v + r * 0.7, top + 0.2, top + h, C.concrete); if (k.lod) k.cyl(u + r * 0.5, v, top + h, top + h + 1.2, 0.5, 0.5, C.rail, 8); }
}

export default { id: 'w398078187', name: 'Centre for Nano Science and Engineering', origin: [-64.5, 330.5], deg: 0, build };
