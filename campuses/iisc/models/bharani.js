// Bharani (LB-Block, OSM w346811791): the same plan as Ashwini, two octagonal ring blocks round
// circular lawn courts joined by a link. The aerial (looked at, not traced) shows both courts
// clearly, about 13 m across, in a flat terracotta roof, and a paved link between the rings.
// Two storeys assumed (Open Buildings median 4.5 m with a third of the roof seen).
// Not in the map yet: dev/model.html?m=bharani.
//
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { ringHostel, wood, hostelColours } from './parts.js';

const B = { id: 'w346811791', origin: [-249.5, -275.82] };
const FRAME = [-278, -318, -222, -234];
const COURTS = [[-249.1, -260.7], [-250.2, -292.0]];      // ring centres from the outline; both courts seen on the aerial
const DOOR = [-238.3, -277.5];                            // the link's east face, where the aerial shows paving

function build(k, C0, b, toLocal) {
  ringHostel(k, C0, b, toLocal, { courts: COURTS, r: 6.5, depth: 1.5, floors: 2, door: DOOR, columns: 14 });
  const C = hostelColours(C0), [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [b.footprint.map(toLocal)], [[...toLocal(DOOR), 9]], C, { seed: 11 });
}

export default { basis: 'aerial', id: B.id, name: 'Bharani (LB-Block)', origin: B.origin, deg: 0, build };
