// Main Guest House (OSM r16170559). Evidence in ref/models.md.
// The aerial (looked at, not traced) matches the OSM outline and its lawn court: flat concrete
// roofs, a red-tiled terrace at the south-west, and a small hipped terracotta roof on the east
// side of the south block (read as the porch). No photo of its faces was found: cream walls,
// two storeys and the window bays are assumed.
// Not in the map yet: models.html?m=mgh.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const G = { id: 'r16170559', origin: [304, 86] };
const FRAME = [250, 40, 356, 132];
const PORCH = [308.5, 66.5, 316.5, 77.5];          // x0 y0 x1 y1: the hipped roof on the aerial
const TERRACE = [281, 61, 298, 67.5];              // the red-tiled terrace

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'concrete', frame: FRAME, seed: 151, open: [[312, 60, 12]] });
  const [a0, b0] = toLocal([PORCH[0], PORCH[1]]), [a1, b1] = toLocal([PORCH[2], PORCH[3]]);
  for (const u of [a1 - 0.3]) for (const v of [b0 + 0.3, b1 - 0.3]) k.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, 0, 3.3, C.trim);
  k.box(a0, a1, b0, b1, 3.3, 3.55, C.trim);
  k.roof(a0, a1, b0, b1, 3.55, 5.4, 'v', C.tile, { hipA: 2.5, hipB: 2.5, over: 0.5 });
  const [t0, s0] = toLocal([TERRACE[0], TERRACE[1]]), [t1, s1] = toLocal([TERRACE[2], TERRACE[3]]);
  k.box(t0, t1, s0, s1, top + 0.23, top + 0.27, C.tile);
  for (const h of (b.holes || [])) k.flat(h.map(toLocal), 0.06, C.lawn);
}

export default { id: G.id, name: 'Main Guest House', origin: G.origin, deg: 0, build };
