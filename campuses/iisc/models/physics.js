// Department of Physics (OSM w696136986), in the north-west. Evidence in ref/models.md.
// The OSM outline is a loose U; the plan here is redrawn from the aerial (looked at, not traced,
// good to about 3 m) as three wings round a lawn: a bar at the south-west, a block at the
// south-east and a long wing up the east side, all with flat tan roofs, solar panels on two.
// The wings north-west of the lawn are the Centre for High Energy Physics (chep.js).
// No photo of its faces was found: four storeys are from OSM levels; cream walls and the window
// bays are assumed.
// Not in the map yet: models.html?m=physics.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const FRAME = [-318, 392, -192, 522];
const SW = [[-294, 423], [-256, 434], [-252, 419], [-290, 408]];
const SE = [[-252, 436], [-222, 446], [-216, 428], [-247, 418]];
const EAST = [[-236, 506], [-218, 503], [-221, 468], [-211, 466], [-214, 440], [-233, 444]];
const S = { floors: 4, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'flatRoof' };

function build(k, C0, b, toLocal) {
  const a = plainHostel(k, C0, b, toLocal, { ...S, ring: SW, frame: FRAME, seed: 211, open: [[-245, 470, 22]] });
  const c = plainHostel(k, C0, b, toLocal, { ...S, ring: SE, door: [-234, 423] });
  const e = plainHostel(k, C0, b, toLocal, { ...S, ring: EAST });
  solar(k, c.fp, [], c.top, a.C.solar); solar(k, e.fp.slice(2), [], e.top, a.C.solar);
  k.flat([[-250, 448], [-238, 448], [-238, 500], [-246, 500]].map(toLocal), 0.04, a.C.lawn);
}

export default { id: 'w696136986', name: 'Department of Physics', origin: [-239, 441.9], deg: 0, build };
