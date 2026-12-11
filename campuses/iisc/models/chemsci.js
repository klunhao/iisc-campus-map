// Chemical Sciences Building (OSM r9675593), the large complex in the north. Evidence in
// ref/models.md.
// The aerial (looked at, not traced) matches the OSM outline and its three courts: blocks of
// flat tan roofs with white frames over their terraces, a rounded hall bulging out on the west
// side, and a small hipped tiled roof on the east side.
// No photo of its faces was found: four storeys, tan walls and the window bays are assumed.
// Not in the map yet: models.html?m=chemsci.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const FRAME = [-185, 385, -40, 600];
const TILED = [-79, 505, -64, 521];                 // x0 y0 x1 y1: the hipped tile roof on the aerial
const TERRACES = [[-150, 548, -128, 566], [-98, 538, -76, 556], [-92, 482, -72, 500], [-148, 458, -126, 476], [-102, 418, -82, 436]];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 4, fl: 3.6, wall: 'tan', parapet: 'trim', roof: 'flatRoof', door: [-150, 508], frame: FRAME, seed: 227 });
  const [a0, b0] = toLocal([TILED[0], TILED[1]]), [a1, b1] = toLocal([TILED[2], TILED[3]]);
  k.box(a0, a1, b0, b1, 0, 4.2, C.cream);
  k.roof(a0, a1, b0, b1, 4.2, 7, 'v', C.tile, { hipA: 6, hipB: 6, over: 0.6 });
  // the white frames over the roof terraces
  if (k.lod) for (const t of TERRACES) {
    const [u0, v0] = toLocal([t[0], t[1]]), [u1, v1] = toLocal([t[2], t[3]]);
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) k.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, top, top + 3, C.trim);
    k.box(u0 - 0.3, u1 + 0.3, v0 - 0.3, v0 + 0.3, top + 3, top + 3.3, C.trim); k.box(u0 - 0.3, u1 + 0.3, v1 - 0.3, v1 + 0.3, top + 3, top + 3.3, C.trim);
    if (k.lod > 1) for (let u = u0 + 3; u < u1; u += 3) k.box(u - 0.12, u + 0.12, v0, v1, top + 3.05, top + 3.25, C.trim);
  }
}

export default { id: 'r9675593', name: 'Chemical Sciences Building', origin: [-110.2, 499.9], deg: 0, build };
