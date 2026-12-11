// Little Elly, the preschool (OSM w1117442650). The OSM outline is a loose box; the plan here
// is redrawn from the aerial (looked at, not traced, good to about 3 m): a small house of pale
// flat roofs with a pitched tile roof over its north-east room. Walls cannot be seen: white
// plaster, one storey and the window bays are assumed (the map's 7.8 m is an estimate).
// Not in the map yet: models.html?m=littleelly.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, gableWing, wood } from './parts.js';

const PARTS = [
  { ring: [[49.5, -171.5], [56.5, -171.5], [56.5, -183], [47.5, -183], [47.5, -177.5], [49.5, -177.5]], floors: 1, roof: 'whiteRoof', wall: 'white' },
  { tile: [56.5, -178, 63, -172], floors: 1, fl: 3.2, wall: 'white' },
  { flat: [56.5, -183.5, 62, -178], floors: 1, roof: 'whiteRoof', wall: 'white' },
];
const FRAME = [36,-196,74,-160];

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
  compound(k, C0, b, toLocal, PARTS, FRAME, 441);
}

export default { basis: 'aerial', id: 'w1117442650', name: 'Little Elly', origin: [53.3,-178], deg: 0, build };
