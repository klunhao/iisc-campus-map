// The north outline of OSM r9675592, which the map calls Centre for Campus Management and
// Development (north block). The pictures show it is not an office: it is the intake shed of the
// Aerospace department's open-circuit wind tunnel (running since 1959), whose tunnel carries on
// west under a chain of sheet roofs, outside this outline.
// Seen (looked at, not kept):
// - Wikimedia Commons, "Open circuit wind tunnel" 1 to 5 ("Wind tunnel inlet at IISc,
//   Bangalore", November 2024), geotagged on the bare strip along this shed's east side: the
//   east wall is the tunnel's mouth, one honeycomb grid of small grey cells from a low kerb to
//   the eaves, about 5 m high, between two cream plaster piers; over it a dark band and a
//   rounded bright blue lip; above that the gable, clad in blue sheet, its peak at mid wall; a
//   small louvre low on the north pier; bare earth in front.
// - Connect with IISc, "The Open-Circuit Wind Tunnel" (2017), old air photo: a gabled shed with
//   the tunnel as a long tail and the round water tank north of the tail, as on today's aerial.
// - The aerial (not traced, good to about 3 m): shed about 17 x 26 m under a grey-blue sheet
//   roof, ridge east-west (an earlier version of this model had it north-south); a lower roof
//   about 12 x 12 m on its west side, ridge east-west, the start of the tunnel.
// Assumed: heights (from the pictures, by eye), the north, south and west walls (plain, same
// plaster as the piers; not seen), the west gable in the same blue sheet.
// Not in the map yet: models.html?m=ccmd-c.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours } from './parts.js';

const D = { id: 'r9675592_2', origin: [-45.93, -628.89] };
const SHED = [-49, -640, -32, -614], ANNEXE = [-62, -631.5, -49.5, -619];   // x0 y0 x1 y1
const STRIP = [-32, -640, -26.5, -614];                                     // bare earth before the mouth
const EAVE = 5.7, RISE = 3.0, PIER = 1.6;
const P = { wall: '#efe2d0', roof: '#8d95a8', blue: '#35a3d8', cell: '#3f4245', grid: '#aeb2b3', band: '#4a4c4e', mouth: '#777b7d' };

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const box = ([x0, y0, x1, y1]) => [...toLocal([x0, y0]), ...toLocal([x1, y1])];
  const [u0, v0, u1, v1] = box(SHED);

  // the shed: plain walls, sheet roof with the ridge east-west, blue sheet gables
  k.box(u0, u1, v0, v1, 0, EAVE, P.wall);
  k.roof(u0, u1, v0, v1, EAVE, EAVE + RISE, 'u', P.roof, { gable: P.blue, over: 0.5 });

  // the mouth, on the east wall: honeycomb between the two end piers, dark band, blue lip
  const m0 = v0 + PIER, m1 = v1 - PIER, top = 4.9;
  k.box(u1, u1 + 0.25, v0 - 0.1, v1 + 0.1, 0, 0.15, C.concrete);                 // kerb
  k.box(u1, u1 + 0.04, m0, m1, 0.15, top, k.lod ? P.cell : P.mouth);
  if (k.lod) {
    const step = k.lod > 1 ? 0.4 : 0.8, nv = Math.round((m1 - m0) / step), nh = Math.round((top - 0.15) / step);
    for (let i = 0; i <= nv; i++) { const v = m0 + (m1 - m0) * i / nv; k.box(u1 + 0.04, u1 + 0.1, v - 0.03, v + 0.03, 0.15, top, P.grid); }
    for (let j = 0; j <= nh; j++) { const h = 0.15 + (top - 0.15) * j / nh; k.box(u1 + 0.04, u1 + 0.1, m0, m1, h - 0.03, h + 0.03, P.grid); }
  }
  k.box(u1, u1 + 0.3, m0, m1, top, top + 0.4, P.band);
  k.box(u1, u1 + 0.55, v0 + 0.2, v1 - 0.2, top + 0.4, EAVE, P.blue);
  if (k.lod > 1) k.box(u1 + 0.55, u1 + 0.65, v0 + 0.2, v1 - 0.2, top + 0.5, EAVE - 0.1, P.blue);   // the lip's rounded nose
  if (k.lod) k.box(u1, u1 + 0.05, v1 - PIER + 0.4, v1 - PIER + 1.1, 0.3, 1.1, C.vent);            // louvre on the north pier
  const [s0, t0, s1, t1] = box(STRIP);
  k.flat([[s0, t0], [s1, t0], [s1, t1], [s0, t1]], 0.02, C.earth);

  // the start of the tunnel on the west side: lower, ridge east-west
  const [a0, b0, a1, b1] = box(ANNEXE);
  k.box(a0, a1, b0, b1, 0, 4, P.wall);
  k.roof(a0, a1, b0, b1, 4, 6, 'u', P.roof, { gable: P.wall, over: 0.4 });
}

export default { basis: 'pictures', id: D.id, name: 'Centre for Campus Management and Development (north block)', origin: D.origin, deg: 0, build };
