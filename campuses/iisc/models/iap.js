// Instrumentation and Applied Physics (OSM w37945494).
// The OSM outline is roughly right but misses the steps; the plan here is redrawn from the
// aerial (looked at, not traced, good to about 3 m): blocks round a paved court with a tree,
// white roofs on the north and east blocks, flat concrete on the south block with a
// terracotta-tiled part at its east and on the west block, and a small pavilion under a hipped
// tile roof at the south-east corner. No photo of its faces was found: cream walls, three
// storeys (a guess: the map height is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=iap.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37945494', origin: [409.2, -569.6] };
const FRAME = [372, -608, 448, -528];
const RING = [[395, -547], [419, -547], [419, -539], [430, -539], [430, -547], [433, -547], [433, -561], [436, -565], [436, -588], [429, -588], [429, -594], [399, -594], [399, -590], [388, -588], [388, -561], [390, -561], [390, -549], [395, -549]];
const COURT = [[399, -575], [421, -575], [421, -562], [399, -562]];
const WHITE = [[395, -561, 433, -547], [419, -547, 430, -539], [421, -575, 436, -561]];
const TILE = [[411, -586, 436, -575], [388, -575, 394, -561]];
const PAVILION = [430, -594, 438, -586];
// A flat patch of another roof colour, just above the roof: box = [x0, y0, x1, y1] campus metres.
const patch = (k, toLocal, [x0, y0, x1, y1], top, colour) => { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0 + 0.4, a1 - 0.4, b0 + 0.4, b1 - 0.4, top + 0.23, top + 0.3, colour); };

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: RING, holes: [COURT], floors: 3, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [412, -594], frame: FRAME, seed: 211, open: [[434, -590, 7]] });
  for (const w of WHITE) patch(k, toLocal, w, top, C.whiteRoof);
  for (const t of TILE) patch(k, toLocal, t, top, C.tile);
  const [a0, b0] = toLocal([PAVILION[0], PAVILION[1]]), [a1, b1] = toLocal([PAVILION[2], PAVILION[3]]);
  k.box(a0, a1, b0, b1, 0, 3.2, C.cream);
  k.roof(a0, a1, b0, b1, 3.2, 5.4, 'u', C.tile, { hipA: 4, hipB: 4, over: 0.6 });
  const [cu, cv] = toLocal([424, -568]);
  if (k.lod) k.sphere(cu, cv, 5, 3.5, C.leaf, 8, 6);
}

export default { basis: 'aerial', id: P.id, name: 'Instrumentation and Applied Physics', origin: P.origin, deg: 0, build };
