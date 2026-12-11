// Hangar (OSM w93587580), east of Aerospace Engineering.
// Seen on the aerial (looked at, not traced, good to about 3 m): a tan sheet roof with a
// north-south ridge, its west half under tree crowns. The OSM outline is a box about 8 m too far
// west; the plan here is a rectangle redrawn round the ridge (the hidden west edge is assumed
// symmetric). Assumed: concrete-grey walls, eaves at 5 m (the map's height is an estimate), the
// high windows and the big door on the south end.
// Not in the map yet: models.html?m=aero-hangar.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, offsetRing } from './parts.js';

const H = { id: 'w93587580', origin: [-157.4, 610.5] };
const BOX = [-158, 603, -140, 620];                 // x0 y0 x1 y1

// A metal-roofed shed in the current frame: walls to the eaves, a low-pitched sheet roof with its
// ridge along `axis`, and a strip of high windows on every side.
function shed(k, C, [u0, v0, u1, v1], eaves, axis, wall, roof) {
  const ring = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], span = axis === 'u' ? v1 - v0 : u1 - u0;
  k.prism(offsetRing(ring, 0.3), 0, 0.3, C.granite);
  k.prism(ring, 0, eaves, wall);
  k.roof(u0, u1, v0, v1, eaves, eaves + Math.max(1.2, span * 0.09), axis, roof, { gable: wall, over: 0.6 });
  k.edges(ring, (len) => {
    if (!k.lod) { k.box(1, len - 1, -0.02, 0.04, eaves - 2.2, eaves - 1.0, C.glass); return; }
    const n = Math.max(1, Math.round(len / 6)), p = len / n;
    for (let j = 0; j < n; j++) k.box(j * p + 0.8, (j + 1) * p - 0.8, -0.02, 0.05, eaves - 2.2, eaves - 1.0, C.glass);
  });
  return eaves + Math.max(1.2, span * 0.09);
}

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), [u0, v0] = toLocal([BOX[0], BOX[1]]), [u1, v1] = toLocal([BOX[2], BOX[3]]);
  shed(k, C, [u0, v0, u1, v1], 5, 'v', C.concrete, C.flatRoof);
  k.box((u0 + u1) / 2 - 4, (u0 + u1) / 2 + 4, v0 - 0.08, v0 + 0.02, 0.3, 4.2, C.shutter);      // hangar door
}

export default { basis: 'aerial', id: H.id, name: 'Hangar', origin: H.origin, deg: 0, build };
