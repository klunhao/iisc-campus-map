// Centre for High Energy Physics (OSM w696136985), joined to the Department of Physics
// (physics.js). Evidence in ref/models.md.
// The OSM outline is a loose V; the plan here is redrawn from the aerial (looked at, not traced,
// good to about 3 m): a wing running west-south-west and a wing running north, both with solar
// panels on flat tan roofs, meeting at a round hub.
// No photo of its faces was found: four storeys are from OSM levels; cream walls and the window
// bays are assumed.
// Not in the map yet: models.html?m=chep.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const WEST = [[-300, 458], [-262, 470], [-257, 456], [-296, 443]];
const NORTH = [[-262, 512], [-245, 509], [-248, 476], [-264, 478]];
const HUB = [-256, 466];
const S = { floors: 4, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'flatRoof' };

function build(k, C0, b, toLocal) {
  const w = plainHostel(k, C0, b, toLocal, { ...S, ring: WEST, frame: [-322, 428, -226, 528], seed: 223, open: [[-240, 470, 16]] });
  const n = plainHostel(k, C0, b, toLocal, { ...S, ring: NORTH });
  solar(k, w.fp, [], w.top, w.C.solar); solar(k, n.fp, [], n.top, w.C.solar);
  const [u, v] = toLocal(HUB);
  k.cyl(u, v, 0, w.top + 0.6, 7, 7, w.C.cream, k.lod > 1 ? 20 : 12);
  k.cyl(u, v, w.top + 0.6, w.top + 0.85, 7.3, 7.3, w.C.trim, k.lod > 1 ? 20 : 12);
}

export default { basis: 'aerial', id: 'w696136985', name: 'Centre for High Energy Physics', origin: [-266.3, 467.9], deg: 0, build };
