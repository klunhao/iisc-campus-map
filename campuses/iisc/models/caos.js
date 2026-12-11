// Centre for Atmospheric and Oceanic Sciences (OSM r11005616). The OSM outline sits about 4 m
// off and misses the south-west block and half the tiled wing; the plan here is redrawn from
// the aerial (looked at, not traced, good to about 3 m): pale flat-roofed wings on the west,
// south and east of a wooded court that is open to the north, a block stepping out at the
// south-west, a few solar panels on the east wing, and a wing under a pitched tile roof at the
// north-east. Walls cannot be seen: white plaster, two storeys and the window bays are
// assumed (the map's 8.4 m is an estimate).
// Not in the map yet: models.html?m=caos.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, gableWing, wood, solar } from './parts.js';

const PARTS = [
  { ring: [[522.5, -156], [533.5, -156], [533.5, -181], [549, -181], [549, -166], [556, -166], [556, -192], [534, -192], [534, -197], [525.5, -197], [525.5, -170], [522.5, -170]], floors: 2, roof: 'concrete', wall: 'white', door: [545, -192] },
  { tile: [550.5, -166, 567, -154], floors: 2, wall: 'white' },
];
const FRAME = [508,-204,578,-142];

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
  const { C } = compound(k, C0, b, toLocal, PARTS, FRAME, 451);
  const [u0, v0] = toLocal([549, -186]), [u1, v1] = toLocal([556, -170]);
  solar(k, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [], 0.3 + 3.2 * 2 + 0.22, C.solar);
}

export default { basis: 'aerial', id: 'r11005616', name: 'Centre for Atmospheric and Oceanic Sciences', origin: [539.2,-169.1], deg: 0, build };
