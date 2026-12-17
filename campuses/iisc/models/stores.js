// Central Purchase and Stores (OSM w1293925367). The OSM outline is a loose box, twice the
// building: its east half is trees and bare ground. The plan here is redrawn from the aerial
// (looked at, not traced, good to about 3 m): a long block with a flat terracotta roof, a stub
// running north from it, and white and red flat roofs stepping east along the same south line.
// Walls cannot be seen: cream plaster, two storeys (one on the east end) and the window bays
// are assumed (the map's 12.2 m is an estimate).
// Not in the map yet: models.html?m=stores.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, gableWing, wood } from './parts.js';

const PARTS = [
  { flat: [-26, -385, 0, -368], floors: 2, roof: 'tile', door: [-13, -385] },
  { flat: [-7, -368, 1, -358], floors: 2, roof: 'tile' },
  { flat: [1, -385, 9, -375], floors: 2, roof: 'whiteRoof' },
  { flat: [9, -385, 14, -379], floors: 1, roof: 'tile' },
  { flat: [14, -385, 25, -379], floors: 1, roof: 'whiteRoof' },
];
const FRAME = [-34,-392,34,-352];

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
  compound(k, C0, b, toLocal, PARTS, FRAME, 431);
}

export default { basis: 'aerial', id: 'w1293925367', name: 'Central Purchase and Stores', origin: [12.8,-371.4], deg: 0, build };
