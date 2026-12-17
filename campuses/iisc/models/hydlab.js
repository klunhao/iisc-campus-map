// Hydraulics Lab (OSM w37974752).
// The OSM outline covers the lab and its yard; the plan here is redrawn from the aerial
// (looked at, not traced, good to about 3 m): a big shed under a grey sheet roof with a ridge
// running north-south on the east, and low concrete-roofed rooms along its west side. The
// narrow north part of the outline is under trees and is kept as a low block. No photo of its
// faces was found: the shed's height (about 8 m, the map's estimate), cream walls and the
// high windows are assumed.
// Not in the map yet: models.html?m=hydlab.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, hostelColours, windows } from './parts.js';

const P = { id: 'w37974752', origin: [495.7, -547.4] };
const SHED = [495, -571, 515, -534];                // x0 y0 x1 y1
const ANNEX = [[483, -538], [495, -538], [495, -571], [483, -571]];
const NORTH = [[479, -513], [492, -513], [492, -534], [479, -534]];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  plainHostel(k, C0, b, toLocal, { ring: ANNEX, floors: 1, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'concrete' });
  plainHostel(k, C0, b, toLocal, { ring: NORTH, floors: 1, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'concrete' });
  const [a0, b0] = toLocal([SHED[0], SHED[1]]), [a1, b1] = toLocal([SHED[2], SHED[3]]), ring = [[a0, b1], [a1, b1], [a1, b0], [a0, b0]];
  k.prism(ring, 0, 7, C.cream);
  windows(k, ring, { floors: 1, fl: 7, sill: 4.2, hh: 1.6, w: 2.2, pitch: 5, glass: C.glass, trim: C.trim, frame: C.frame, shade: 0.3 });
  k.roof(a0, a1, b0, b1, 7, 8.6, 'v', C.paver, { gable: C.cream, over: 0.5 });
}

export default { basis: 'aerial', id: P.id, name: 'Hydraulics Lab', origin: P.origin, deg: 0, build };
