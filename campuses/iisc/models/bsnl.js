// BSNL Customer Service Centre (OSM w102765292). The OSM outline is a loose 43 x 35 m box of
// trees; the aerial (looked at, not traced, good to about 3 m) shows only one terracotta tiled
// roof through the canopy in its north-east. The model is a single wing under a pitched tile
// roof placed on that roof: its exact size, the ridge direction, cream walls and one tall
// storey are assumed (the map's 7.8 m is an estimate).
// Not in the map yet: models.html?m=bsnl.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, gableWing, wood } from './parts.js';

const BOX = [283, -357, 298, -337];                 // x0 y0 x1 y1
const FRAME = [262, -372, 312, -326];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), [u0, v0] = toLocal([BOX[0], BOX[1]]), [u1, v1] = toLocal([BOX[2], BOX[3]]);
  k.box(u0 - 0.4, u1 + 0.4, v0 - 0.4, v1 + 0.4, 0, 0.3, C.granite);
  gableWing(k, [u0, v0, u1, v1], { floors: 1, fl: 4, h0: 0.3, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame });
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [[[u0, v0], [u1, v0], [u1, v1], [u0, v1]]], [], C, { seed: 521 });
}

export default { basis: 'aerial', id: 'w102765292', name: 'BSNL Customer Service Centre', origin: [281.5, -353.5], deg: 0, build };
