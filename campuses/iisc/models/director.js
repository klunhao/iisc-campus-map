// Director's Bungalow (OSM w696136972), south of the round lawn at the end of its drive. The
// OSM outline is a loose square; the plan here is redrawn from the aerial (looked at, not
// traced, good to about 3 m): a long house under a hipped Mangalore-tile roof, a lower tiled
// verandah roof along its north front with a tiled porch on the drive, and a small flat
// concrete-roofed block behind (south). Walls cannot be seen: cream plaster, two storeys on
// the main house (a guess; the map's 7 m is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=director.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, gableWing, wood } from './parts.js';

const MAIN = [175, -7, 207, 4];                     // x0 y0 x1 y1
const VERANDAH = [180, 4, 200, 9];
const PORCH = [187.5, 9, 194, 12.5];
const BACK = [[183, -14], [189, -14], [189, -7], [183, -7]];
const FRAME = [158, -30, 222, 14];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), box = (q) => [...toLocal([q[0], q[1]]), ...toLocal([q[2], q[3]])];
  const [u0, v0, u1, v1] = box(MAIN);
  k.box(u0 - 0.5, u1 + 0.5, v0 - 0.5, v1 + 0.5, 0, 0.4, C.granite);
  gableWing(k, [u0, v0, u1, v1], { floors: 2, fl: 3.5, h0: 0.4, hip: true, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame });
  // the verandah: a floor, columns and a lean-to tile roof against the front wall
  const [a0, b0, a1, b1] = box(VERANDAH);
  k.box(a0, a1, b0, b1, 0, 0.4, C.granite);
  const nc = k.lod ? 6 : 3;
  for (let i = 0; i <= nc; i++) k.cyl(a0 + 0.3 + (a1 - a0 - 0.6) * i / nc, b1 - 0.3, 0.4, 3.3, 0.18, 0.18, C.trim, 8);
  k.poly([[a0 - 0.4, b1 + 0.4, 3.2], [a1 + 0.4, b1 + 0.4, 3.2], [a1 + 0.4, b0, 4.5], [a0 - 0.4, b0, 4.5]], C.tile, [(a0 + a1) / 2, (b0 + b1) / 2, 0]);
  k.poly([[a0 - 0.4, b1 + 0.4, 3.2], [a1 + 0.4, b1 + 0.4, 3.2], [a1 + 0.4, b0, 4.5], [a0 - 0.4, b0, 4.5]].reverse(), C.cream, [(a0 + a1) / 2, (b0 + b1) / 2, 9]);
  // the porch on the drive
  const [p0, q0, p1, q1] = box(PORCH);
  for (const u of [p0 + 0.3, p1 - 0.3]) for (const v of [q0 + 0.3, q1 - 0.3]) k.box(u - 0.25, u + 0.25, v - 0.25, v + 0.25, 0, 3.3, C.trim);
  k.box(p0, p1, q0, q1, 3.3, 3.5, C.trim);
  k.roof(p0, p1, q0 - 1.5, q1, 3.5, 5.1, 'v', C.tile, { gable: C.cream, over: 0.4 });
  plainHostel(k, C0, b, toLocal, { ring: BACK, floors: 1, wall: 'cream', parapet: 'trim', roof: 'concrete' });
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, v0 - 2], [[[u0, v0], [u1, v0], [u1, v1], [u0, v1]], BACK.map(toLocal)], [], C, { seed: 541 });   // trees behind; the front is the lawn and drive
}

export default { basis: 'aerial', id: 'w696136972', name: "Director's Bungalow", origin: [187.1, -7.8], deg: 0, build };
