// Low Speed Aerodynamics Lab (OSM w351346160), north of Aerospace Engineering.
// Seen on the aerial (looked at, not traced): the OSM outline, a 27 m x 50 m rectangle turned
// about 29 degrees, matches a tan sheet roof with a faint ridge along its length (the north-east
// corner is under trees). Assumed: concrete-grey walls, eaves at 8 m (the map's height is an
// estimate), the high windows and the shed door on the south end.
// Not in the map yet: models.html?m=lsal.
// Local frame: world-aligned (u east, v north), origin at the building centroid; the shed is
// drawn in a frame on its south corner, turned to the outline.
import { hostelColours, offsetRing } from './parts.js';

const L = { id: 'w351346160', origin: [-322.8, 781.6] };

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
  const C = hostelColours(C0), [p, q, r] = b.footprint.map(toLocal);
  const w = Math.hypot(q[0] - p[0], q[1] - p[1]), len = Math.hypot(r[0] - q[0], r[1] - q[1]);
  k.frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, () => {
    shed(k, C, [0, 0, w, len], 8, 'v', C.concrete, C.flatRoof);
    k.box(w / 2 - 4, w / 2 + 4, -0.08, 0.02, 0.3, 5.3, C.shutter);
  });
}

export default { basis: 'aerial', id: L.id, name: 'Low Speed Aerodynamics Lab', origin: L.origin, deg: 0, build };
