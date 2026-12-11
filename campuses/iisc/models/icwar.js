// Interdisciplinary Centre for Water Research (OSM w37947761), south of Organic Chemistry.
// The OSM outline is a loose box round the compound; the plan here is redrawn from the aerial
// (looked at, not traced, good to about 3 m): a row of flat terracotta roofs along the north
// (it crosses the map's line between this outline and Organic Chemistry's), a small tiled wing
// and a red flat roof in the middle, and along the south a big blue-grey sheet roof, a tan
// terrace and a pale flat roof, with a small tiled wing at the west. Walls cannot be seen:
// cream plaster, the storeys (two on the big blocks, one on the small) and the window bays
// are assumed (the map's 12.2 m is an estimate).
// Not in the map yet: models.html?m=icwar.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, gableWing, wood } from './parts.js';

const PARTS = [
  { flat: [287, -523, 303, -510], floors: 2, roof: 'tile' },
  { flat: [303, -523, 334, -516], floors: 1, roof: 'tile' },
  { tile: [305, -547, 312, -532], floors: 1 },
  { flat: [312, -543, 328, -536], floors: 1, roof: 'tile' },
  { flat: [281, -563, 311, -547], floors: 2, roof: 'paver', wall: 'modern' },
  { flat: [311, -563, 329, -550], floors: 2 },
  { flat: [329, -565, 341, -547], floors: 1, roof: 'concrete' },
  { tile: [270, -562, 281, -540], floors: 1 },
];
const FRAME = [256,-572,346,-506];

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
  compound(k, C0, b, toLocal, PARTS, FRAME, 421);
}

export default { basis: 'aerial', id: 'w37947761', name: 'Interdisciplinary Centre for Water Research', origin: [300.3,-540.9], deg: 0, build };
