// New Hostel Complex, Block 2 (OSM w37931110): a big block of wings stepping round courts, west
// of S-Block. The aerial (looked at, not traced) agrees with the OSM outline to about 3 m: flat
// terracotta roofs with pale parapets, rows of solar panels on most wings, a square court of
// trees in the east part that the outline leaves out (added here), and a low octagonal
// red-roofed hall in the south-west corner, which the outline squares off (left as the outline
// has it). Four storeys from OSM (height 15 m, 4 levels). Cream walls, as on the other hostels
// here, and the window bays are assumed.
// Not in the map yet: models.html?m=nhc2.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar, inPoly } from './parts.js';

const N = { id: 'w37931110', origin: [-273.14, -200.77] };
const FRAME = [-322, -252, -222, -142];
const COURT = [[-259, -200], [-244, -200], [-244, -187], [-259, -187]];   // the court of trees (aerial), missing in OSM

function build(k, C0, b, toLocal) {
  const fp = b.footprint.map(toLocal), court = COURT.map(toLocal);
  const holes = court.every((p) => inPoly(p, fp)) ? [COURT] : [];
  const r = plainHostel(k, C0, b, toLocal, { ring: b.footprint, holes, floors: 4, wall: 'cream', parapet: 'trim', roof: 'tile', pitch: 4.6, door: [-262.5, -167], frame: FRAME, seed: 301 });
  solar(k, r.fp, r.holes, r.top, r.C.solar);
}

export default { basis: 'aerial', id: N.id, name: 'New Hostel Complex - Block 2', origin: N.origin, deg: 0, build };
