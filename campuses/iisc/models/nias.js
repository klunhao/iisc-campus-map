// National Institute of Advanced Studies (NIAS), main building (x_nias_main).
// The map's outline is a box about 15 m too far west and half the size of the building; the plan
// here is redrawn from the aerial (looked at, not traced, good to about 3 m): a main block with
// a pale flat roof carrying three long vaulted rooflights and a terracotta-tiled west edge, a
// narrower north wing joined to it at the east end round a lawn, and a small tile-roofed entrance
// pavilion on the west side. Assumed: two storeys (the map's 12.2 m is an estimate), cream
// walls, the window bays.
// Not in the map yet: models.html?m=nias.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, gableWing } from './parts.js';

const N = { id: 'x_nias_main', origin: [-160.6, 924.2] };
const RING = [[-163, 909], [-128, 909], [-128, 938], [-126, 938], [-126, 958], [-165, 958], [-165, 946], [-133, 946], [-133, 938], [-163, 938]];
const LAWN = [[-163, 938], [-133, 938], [-133, 946], [-163, 946]];
const VAULTS = [[-157, -150], [-148, -141], [-139, -132]], VY = [913, 931];     // x ranges, y range
const PORCH = [-176, 920, -163, 930];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: RING, floors: 2, fl: 3.8, wall: 'cream', parapet: 'tile', roof: 'whiteRoof' });
  k.flat(LAWN.map(toLocal), 0.05, C.lawn);
  for (const [x0, x1] of VAULTS) {
    const [u0, v0] = toLocal([x0, VY[0]]), [u1, v1] = toLocal([x1, VY[1]]);
    k.taper((u0 + u1) / 2, (v0 + v1) / 2, top + 0.2, top + 1.5, u1 - u0, v1 - v0, (u1 - u0) * 0.45, v1 - v0, C.concrete);
  }
  const [a0, b0] = toLocal([PORCH[0], PORCH[1]]), [a1, b1] = toLocal([PORCH[2], PORCH[3]]);
  gableWing(k, [a0, b0, a1, b1], { floors: 1, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame, hip: true });
  k.box(a0 - 0.08, a0 + 0.02, (b0 + b1) / 2 - 1.1, (b0 + b1) / 2 + 1.1, 0, 2.5, C.door);
}

export default { basis: 'aerial', id: N.id, name: 'National Institute of Advanced Studies (NIAS)', origin: N.origin, deg: 0, build };
