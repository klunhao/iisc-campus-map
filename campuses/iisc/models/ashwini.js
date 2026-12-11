// Ashwini (LA-Block, OSM w700366985): two octagonal ring blocks, each round a circular lawn
// court, joined by a short link. Evidence in ref/models.md: the aerial (looked at, not traced)
// shows the southern court as a round opening about 11 m across in a flat terracotta roof; a
// hostel tour video shows white plaster, round columns and the name over a stepped doorway.
// Two storeys (OSM height 8 m; Open Buildings sees too little under the trees).
// Not in the map yet: dev/model.html?m=ashwini.
//
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { ringHostel, wood, hostelColours } from './parts.js';

const A = { id: 'w700366985', origin: [-252.8, -396.24] };
const FRAME = [-280, -436, -226, -358];
const COURTS = [[-251.5, -382.6], [-252.3, -410.5]];      // ring centres from the outline; the southern one seen on the aerial
const DOOR = [-262.3, -396];                              // the link's west face, towards Sarvam (side assumed)

function build(k, C0, b, toLocal) {
  ringHostel(k, C0, b, toLocal, { courts: COURTS, r: 5.5, depth: 1.5, floors: 2, door: DOOR });
  const C = hostelColours(C0), [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [b.footprint.map(toLocal)], [[...toLocal(DOOR), 9]], C, { seed: 3 });
}

export default { basis: 'pictures', id: A.id, name: 'Ashwini (LA-Block)', origin: A.origin, deg: 0, build };
