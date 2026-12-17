// New Hostel Complex, Block 1 (OSM w37931111): the tall hostel west of the Faculty Club, built
// like its twin, Block 3 (ngh.js), so the same parts are used.
// Five storeys of 3.1 m from OSM's height of 15 m.
// The aerial (looked at, not traced) shows flat terracotta roofs with pale parapets, rows of
// solar panels, small white tanks on the stair towers, an eight-sided hall at the south-east
// corner and a court of trees in the west block. The OSM outline is kept, but it sits 6 to 10 m
// off the roofs in places and has neither the court nor the eight-sided hall: both left out.
// Assumed (as on Block 3): buff walls, a balcony to each room, dark railings.
// Not in the map yet: models.html?m=nhc1.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, balconyBlock, solar, wood, offsetRing } from './parts.js';

const G = { id: 'w37931111', origin: [-356, -191.2] };
const FRAME = [-424, -246, -306, -122];
const FLOORS = 5, FL = 3.1;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const fp = b.footprint.map(toLocal);
  const top = balconyBlock(k, fp, [], { floors: FLOORS, fl: FL, wall: C.buff, back: C.tan, base: C.concrete, tower: C.buff, trim: C.trim, roof: C.tile,
    rail: C.rail, door: C.door, glass: C.glass, vent: C.vent, short: 6.5 });
  solar(k, fp, [], top, C.solar);
  if (k.lod) k.edges(fp, (len) => { if (len >= 6.5 || len < 2.6) return; k.cyl(len / 2, -1.8, top + 2.75, top + 3.8, 0.6, 0.6, C.trim, 8); });   // tanks on the towers
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [offsetRing(fp, 3)], [[...toLocal([-345, -150]), 9], [...toLocal([-395, -150]), 22]], C, { seed: 211, step: 13 });
}

export default { basis: 'aerial', id: G.id, name: 'New Hostel Complex - Block 1', origin: G.origin, deg: 0, build };
