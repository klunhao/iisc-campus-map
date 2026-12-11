// Inorganic and Physical Chemistry (OSM w1293925368), the old chemistry compound south-east of
// the Main Building. The OSM outline is a loose box round the whole compound; the plan here is
// redrawn from the aerial (looked at, not traced, good to about 3 m): a long wing under a pitched
// Mangalore-tile roof on the north side, more tiled wings west of it (one running south), a
// white-roofed link, and newer flat-roofed blocks at the east and south-east with plant on the
// roof. Walls cannot be seen: cream plaster, two storeys on the main wings and one on the small
// ones, and the window bays are assumed (the map's 12.2 m is an estimate).
// Not in the map yet: models.html?m=ipc.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, gableWing, wood } from './parts.js';

const PARTS = [
  { tile: [311, -424, 340, -409], floors: 2 },
  { tile: [287, -426, 311, -413], floors: 2 },
  { tile: [276, -441, 287, -410], floors: 1 },
  { tile: [287, -438, 301, -429], floors: 1 },
  { flat: [302, -438, 324, -430], floors: 1, roof: 'whiteRoof' },
  { flat: [324, -447, 343, -427], floors: 2, wall: 'modern' },
  { flat: [340, -427, 356, -411], floors: 2 },
];
const FRAME = [262,-454,362,-400];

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
  compound(k, C0, b, toLocal, PARTS, FRAME, 401);
}

export default { basis: 'aerial', id: 'w1293925368', name: 'Inorganic and Physical Chemistry', origin: [310,-426.8], deg: 0, build };
