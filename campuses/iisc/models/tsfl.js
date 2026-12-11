// Turbulent Shear Flow Physics and Engineering Laboratory (OSM w351346161), north of Aerospace.
// Seen on the aerial (looked at, not traced): the OSM outline (a 47 m x 35 m rectangle turned
// about 31 degrees, with a recess in its south-west side) matches tan sheet roofs: one big roof
// with seams across the short way, and a lower strip along the south-west side either side of the
// recess. Drawn as one shed with its ridge across the short way and two low flat-roofed ends.
// Assumed: concrete-grey walls, eaves at 8 m (the map's height is an estimate), the single ridge,
// the high windows.
// Not in the map yet: models.html?m=tsfl.
// Local frame: world-aligned (u east, v north), origin at the building centroid; drawn in a
// frame on the outline's south corner, turned to its long side.
import { hostelColours, offsetRing } from './parts.js';

const T = { id: 'w351346161', origin: [-279.8, 797.4] };
const S = [-292.4, 768.8], E = [-252.1, 793.4], N = [-269.2, 824.2];     // corners of the rectangle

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
  const C = hostelColours(C0), p = toLocal(S), q = toLocal(E), r = toLocal(N);
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), w = Math.hypot(r[0] - q[0], r[1] - q[1]);
  k.frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, () => {
    shed(k, C, [7.5, 0, len, w], 8, 'v', C.concrete, C.flatRoof);
    for (const [v0, v1] of [[0, 11], [25.5, w]]) {                     // the low ends by the recess
      k.box(0.6, 7.5, v0, v1, 0, 5, C.concrete);
      k.box(0.4, 7.5, v0 - 0.2, v1 + 0.2, 5, 5.2, C.flatRoof);
    }
    k.box(len / 2 - 4, len / 2 + 4, -0.08, 0.02, 0.3, 5.3, C.shutter);
  });
}

export default { basis: 'aerial', id: T.id, name: 'Turbulent Shear Flow Physics and Engineering Laboratory', origin: T.origin, deg: 0, build };
