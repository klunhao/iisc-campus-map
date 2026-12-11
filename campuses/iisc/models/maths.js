// Department of Mathematics (OSM w37947768).
// The OSM outline is an L turned 45 degrees and wider than the roofs; trees hide its south-west
// half. The plan here is redrawn from the aerial (looked at, not traced, good to about 3 m)
// where roofs show: pitched Mangalore-tile roofs about 10 m wide, a long wing running
// north-east to south-west and a wing off it to the north-west; the hidden south-west half
// follows the outline. Two storeys (OSM levels). No photo of its faces was found: cream walls
// and the window bays are assumed.
// Not in the map yet: models.html?m=maths.
// Local frame: world-aligned (u east, v north), origin at the building centroid; the wings are
// drawn in a frame turned 45 degrees about the long wing's centre.
import { hostelColours, gableWing } from './parts.js';

const P = { id: 'w37947768', origin: [474.2, -274] };
const CENTRE = [478, -276.4];                       // middle of the long wing, campus metres
const LONG = [-34, -7.5, 34, 3.5];                  // u0 v0 u1 v1 in the turned frame (u north-east)
const ARM = [-2, 3, 8, 31];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), [cu, cv] = toLocal(CENTRE);
  const o = { floors: 2, fl: 3.6, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame };
  k.frame(cu, cv, 45, () => {
    k.box(LONG[0] - 0.4, LONG[2] + 0.4, LONG[1] - 0.4, LONG[3] + 0.4, 0, 0.3, C.granite);
    k.box(ARM[0] - 0.4, ARM[2] + 0.4, ARM[1], ARM[3] + 0.4, 0, 0.3, C.granite);
    k.lift(0.3, () => { gableWing(k, LONG, o); gableWing(k, ARM, o); });
  });
}

export default { id: P.id, name: 'Department of Mathematics', origin: P.origin, deg: 0, build };
