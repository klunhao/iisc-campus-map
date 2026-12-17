// Organic Chemistry (OSM w700172514), the old chemistry compound south-east of the Main
// Building. The OSM outline is a loose box round a wooded compound; the plan here is redrawn
// from the aerial (looked at, not traced, good to about 3 m): a row along the north (a flat
// terracotta terrace, a wing under a pitched Mangalore-tile roof, a white flat roof), a big
// flat terracotta-roofed block at the south-west, and a small tiled roof showing through the
// trees at the east. The middle is trees. Walls cannot be seen: cream plaster, two storeys
// and the window bays are assumed (the map's 12.2 m is an estimate).
// Not in the map yet: models.html?m=orgchem.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, gableWing, wood } from './parts.js';

const PARTS = [
  { flat: [285, -471, 301, -461], floors: 2, roof: 'tile' },
  { tile: [301, -470, 323, -461], floors: 2 },
  { flat: [323, -470, 338, -459], floors: 2, roof: 'whiteRoof' },
  { flat: [269, -506, 293, -481], floors: 2, roof: 'tile' },
  { flat: [329, -499, 338, -490], floors: 1, roof: 'tile' },
];
const FRAME = [258,-516,350,-452];

// The blocks of the compound, in campus metres: { tile: [x0, y0, x1, y1] } is a wing under a
// pitched tile roof, { flat: [x0, y0, x1, y1] } or { ring } a flat-roofed block.
function compound(k, C0, b, toLocal, parts, frame, seed) {
  const C = hostelColours(C0), rings = [];
  for (const p of parts) {
    const q = p.tile || p.flat, ring = p.ring || [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]];
    rings.push(ring.map(toLocal));
    if (p.tile) gableWing(k, [...toLocal([q[0], q[1]]), ...toLocal([q[2], q[3]])], { floors: p.floors, fl: p.fl, hip: p.hip, wall: C[p.wall || 'cream'], roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame });
    else plainHostel(k, C0, b, toLocal, { ring, floors: p.floors, fl: p.fl, wall: p.wall || 'cream', parapet: 'trim', roof: p.roof || 'flatRoof', door: p.door });
  }
  if (frame) { const [x0, y0] = toLocal([frame[0], frame[1]]), [x1, y1] = toLocal([frame[2], frame[3]]); wood(k, [x0, y0, x1, y1], rings, [], C, { step: 14, seed }); }
  return { C, rings };
}

function build(k, C0, b, toLocal) {
  compound(k, C0, b, toLocal, PARTS, FRAME, 411);
}

export default { basis: 'aerial', id: 'w700172514', name: 'Organic Chemistry', origin: [301.1,-482], deg: 0, build };
