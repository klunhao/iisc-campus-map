// Laboratory for Hypersonic and Shock Wave Research (OSM w696136979), north end of campus.
// Seen on the aerial (looked at, not traced): the OSM outline, a 73 m x 32 m box, matches a tan
// sheet roof with an east-west ridge, two rows of four small roof vents and a porch in the
// middle of the south side. Assumed: concrete-grey walls, eaves at 8 m (the map's height is an
// estimate), the high windows.
// Not in the map yet: models.html?m=hypersonic.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, offsetRing, bounds } from './parts.js';

const H = { id: 'w696136979', origin: [-221.2, 840.8] };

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
  const C = hostelColours(C0), [u0, v0, u1, v1] = bounds(b.footprint.map(toLocal));
  const ridge = shed(k, C, [u0, v0, u1, v1], 8, 'u', C.concrete, C.flatRoof), vm = (v0 + v1) / 2;
  if (k.lod) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {      // roof vents
    const u = u0 + (u1 - u0) * (0.32 + i * 0.165), v = vm + s * (v1 - v0) * 0.22;
    k.cyl(u, v, ridge - (ridge - 8) * 0.44 - 0.2, ridge - (ridge - 8) * 0.44 + 0.9, 0.5, 0.5, C.trim, 8);
  }
  const c = u0 + (u1 - u0) * 0.6;                                         // porch
  k.box(c - 3, c + 3, v0 - 4, v0, 3.2, 3.45, C.trim);
  for (const du of [-2.6, 2.6]) k.cyl(c + du, v0 - 3.6, 0, 3.2, 0.2, 0.2, C.frame, 8);
  k.box(c - 1.2, c + 1.2, v0 - 0.08, v0 + 0.02, 0.3, 2.7, C.glass);
}

export default { basis: 'aerial', id: H.id, name: 'Laboratory for Hypersonic and Shock Wave Research', origin: H.origin, deg: 0, build };
