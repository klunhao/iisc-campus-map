// IDR Building (OSM w1263542131): the large new block in the north of the campus.
// Seven storeys of 4.2 m from OSM's height of 30 m (the storey height is a guess for a
// laboratory block).
// The aerial (looked at, not traced) matches the OSM box, which is kept: flat white roofs with
// parapets, solar panels in rows along the whole west side and on part of the north, a lower
// grey roof with a white skylight in the middle (read as an atrium), and plant and ducts along
// the east side.
// No photo of its faces was found: off-white walls, a grey ground floor and bands of windows
// between piers are assumed; the atrium is drawn as a grey patch on the roof, not as a court.
// Not in the map yet: models.html?m=idr.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, solar } from './parts.js';

const I = { id: 'w1263542131', origin: [-88.3, 196] };
const FLOORS = 7, FL = 4.2;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const fp = b.footprint.map(toLocal), [a, s, e, n] = fp;        // corners: west, south, east, north
  // a point inside the box: i along the south side (west to south corner), j along the west side
  const at = (i, j) => [a[0] + (s[0] - a[0]) * i + (n[0] - a[0]) * j, a[1] + (s[1] - a[1]) * i + (n[1] - a[1]) * j];
  const top = shell(k, fp, [], { fl: FL, floors: FLOORS, wall: C.modern, base: C.concrete, trim: C.trim, roof: C.whiteRoof, par: 1.2 });
  k.edges(fp, (len) => {
    for (let f = 0; f < FLOORS; f++) k.box(0.8, len - 0.8, -0.02, 0.05, f * FL + 1.1, f * FL + 3.0, C.glass);
    if (!k.lod) return;
    const m = Math.round(len / 6), p = len / m;
    for (let j = 1; j < m; j++) k.box(j * p - 0.4, j * p + 0.4, 0, 0.15, FL, top, C.modern);
    for (let f = 1; f < FLOORS; f++) k.box(0, len, 0, 0.2, f * FL - 0.15, f * FL + 0.15, C.trim);
  });
  solar(k, [at(0.01, 0.03), at(0.24, 0.03), at(0.24, 0.97), at(0.01, 0.97)], [], top, C.solar);
  solar(k, [at(0.3, 0.72), at(0.62, 0.72), at(0.62, 0.97), at(0.3, 0.97)], [], top, C.solar);
  // the lower grey roof in the middle and its skylight
  k.prism([at(0.34, 0.3), at(0.66, 0.3), at(0.66, 0.62), at(0.34, 0.62)], top + 0.22, top + 0.3, C.concrete);
  k.prism([at(0.44, 0.4), at(0.58, 0.4), at(0.58, 0.56), at(0.44, 0.56)], top + 0.3, top + 0.9, C.trim);
  // plant along the east side, and two stair heads
  if (k.lod) for (let j = 0; j < 6; j++) k.prism([at(0.8, 0.08 + j * 0.1), at(0.92, 0.08 + j * 0.1), at(0.92, 0.14 + j * 0.1), at(0.8, 0.14 + j * 0.1)], top + 0.22, top + 1.6 + (j % 2) * 0.6, C.concrete);
  for (const [i, j] of [[0.3, 0.1], [0.7, 0.85]]) { k.prism([at(i, j), at(i + 0.1, j), at(i + 0.1, j + 0.08), at(i, j + 0.08)], top, top + 3.2, C.modern); }
}

export default { basis: 'aerial', id: I.id, name: 'IDR Building', origin: I.origin, deg: 0, build };
