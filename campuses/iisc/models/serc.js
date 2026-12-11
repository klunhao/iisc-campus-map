// Supercomputer Education and Research Centre (OSM w37945495).
// The aerial (looked at, not traced) matches the OSM outline: one block under a flat tan roof
// with rows of cooling plant and two walled plant yards on it. No photo of its faces was
// found: cream walls, three storeys (a guess: the map height is an estimate) and the window
// bays are assumed; the plant is a few plain boxes where the aerial shows it.
// Not in the map yet: models.html?m=serc.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37945495', origin: [565.9, -475.3] };
const FRAME = [524, -506, 608, -444];
const PLANT = [[556, -467, 568, -463], [557, -481, 569, -477], [573, -466, 585, -462], [572, -480, 586, -476]];   // x0 y0 x1 y1

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 3, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [566, -491], frame: FRAME, seed: 223 });
  if (!k.lod) return;
  for (const [x0, y0, x1, y1] of PLANT) { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0, a1, b0, b1, top + 0.2, top + 2.0, C.concrete); k.box(a0 + 0.5, a1 - 0.5, b0 + 0.5, b1 - 0.5, top + 2.0, top + 2.3, C.vent); }
}

export default { id: P.id, name: 'Supercomputer Education and Research Centre', origin: P.origin, deg: 0, build };
