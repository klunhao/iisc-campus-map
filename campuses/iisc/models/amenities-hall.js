// Amenities Hall (OSM w346811776). The OSM outline is an 11 x 25 m north-south box that lies
// under trees on the aerial except its north end, which sits on the corner of a much larger
// roof: a hall about 25 x 19 m under a pale green sheet roof with a low ridge running east-west
// and three pairs of ridge ventilators. The model takes that green-roofed hall to be the
// Amenities Hall (an assumption: it has no outline of its own in the map), redrawn from the
// aerial (looked at, not traced, good to about 3 m). One tall storey is a guess from the form
// of the roof. White walls and the window bays are assumed.
// Not in the map yet: models.html?m=amenities-hall.
// Local frame: world-aligned (u east, v north), origin at the map building's centroid (the hall
// lies north-east of it).
import { hostelColours, wood } from './parts.js';

const A = { id: 'w346811776', origin: [-123.5, -257.32] };
const FRAME = [-144, -270, -92, -222];
const HALL = [-130, -255, -105, -236];   // x0 y0 x1 y1
const ROOF = '#a9b79c', VENT = '#e6e6e0';

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const [u0, v0] = toLocal([HALL[0], HALL[1]]), [u1, v1] = toLocal([HALL[2], HALL[3]]), eaves = 6, ridge = 8;
  k.box(u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, 0, 0.3, C.granite);
  k.box(u0, u1, v0, v1, 0.3, eaves, C.white);
  k.roof(u0, u1, v0, v1, eaves, ridge, 'u', ROOF, { gable: C.white, over: 0.6 });
  const n = Math.round((u1 - u0) / 4.2), p = (u1 - u0) / n;
  for (let j = 0; j < n; j++) for (const [v, d] of [[v0, -1], [v1, 1]]) {      // high windows down both long sides
    const c = u0 + (j + 0.5) * p;
    k.box(c - 1.1, c + 1.1, Math.min(v, v + d * 0.05), Math.max(v, v + d * 0.05), 3.4, 5.0, C.glass);
  }
  k.box(u1 - 0.02, u1 + 0.06, (v0 + v1) / 2 - 1.4, (v0 + v1) / 2 + 1.4, 0.3, 3.0, C.door);
  if (k.lod) for (const f of [0.15, 0.5, 0.85]) for (const dv of [-0.9, 0.9]) k.cyl(u0 + (u1 - u0) * f, (v0 + v1) / 2 + dv, ridge - 0.3, ridge + 0.5, 0.4, 0.4, VENT, 8);
  const [a0, b0] = toLocal([FRAME[0], FRAME[1]]), [a1, b1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [a0, b0, a1, b1], [[[u0, v0], [u1, v0], [u1, v1], [u0, v1]]], [], C, { seed: 355 });
}

export default { basis: 'aerial', id: A.id, name: 'Amenities Hall', origin: A.origin, deg: 0, build };
