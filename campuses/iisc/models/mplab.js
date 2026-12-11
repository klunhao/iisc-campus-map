// Microelectronics and Photonics building, ECE (OSM w749179605), the narrow building west of
// the ECE main building.
// The aerial (looked at, not traced) matches the OSM outline: a chain of small stepped blocks
// running north-south, flat tan roofs, under trees.
// Four storeys: OSM levels, and the institute's note on its opening calls it G+3
// (iisc.ac.in/events/new-building-inaugurated-in-ece, 2017). An earlier guess here said three.
//
// Seen in pictures (looked at, not kept):
// - a walk round the department (YouTube J-klHGY78ak, "ECE Tour || IISc Bangalore || Indian
//   Institute of Science", 2021, 3:24 to 4:00; the porch's own board reads MICROELECTRONICS &
//   PHOTONICS / DEPARTMENT OF ECE): cream plaster walls with white-framed windows of small
//   panes; on the upper floors a grey rough-cast bay standing out from the wall on brackets,
//   windows high in it; the entrance in an inside corner where the next block steps forward: a
//   flat canopy slab whose front edge is a long teal board with the name in white, a square
//   stone-clad pier at the corner, a glazed double door in a brown timber frame, a tan tile
//   dado, two dark granite steps, a ramp with steel rails along the wall beside it, hexagonal
//   grey pavers in front;
// - the group picture taken at the opening (same iisc.ac.in page, 2017): the same doorway,
//   cream wall, brown timber frames, stone-clad piers.
//
// Still assumed: where on the outline the entrance is. The walk shows no landmark that fixes
// it; it is put on the east side (towards the ECE main building, which the walk reaches next)
// at the southern step of the outline, the one place where a face has the next block standing
// forward on its right. The name is drawn as plain white bars (the sign font lacks some of its
// letters). The grey bays are put on the long east faces only; their number and height, the
// window spacing and every other face are guesses.
// Not in the map yet: models.html?m=mplab.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, windows, wood, offsetRing, inPoly } from './parts.js';

const FL = 3.6, FLOORS = 4, PL = 0.45;
const FRAME = [-44, 190, 14, 284];
const PORCH = [-8.65, 207.9];        // campus metres: middle of the face the entrance is on
const DOOR_OFF = 1.9;                // the door's centre, this far from the inside corner

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, wall: C0.mpWall || '#efe6c9', grey: C0.mpGrey || '#8e8d89', teal: C0.mpTeal || '#1e8796', timber: C0.mpTimber || '#7a4a2e',
    dado: C0.mpDado || '#b9a388', step: C0.mpStep || '#3b3c3f', clad: C0.mpClad || '#cdc4b6', slab: C0.mpSlab || '#d9d4c6', steel: C0.mpSteel || '#b9bdc0' };
  const fp = b.footprint.map(toLocal), n = fp.length, porch = toLocal(PORCH);
  const mid = (i) => { const p = fp[i], q = fp[(i + 1) % n]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const isPorch = (i) => Math.hypot(mid(i)[0] - porch[0], mid(i)[1] - porch[1]) < 1.5;
  // does edge i look east? (a point just east of its middle is outside, and it runs north-south)
  const east = (i) => { const p = fp[i], q = fp[(i + 1) % n], c = mid(i); return Math.abs(q[1] - p[1]) > 3 * Math.abs(q[0] - p[0]) && !inPoly([c[0] + 0.5, c[1]], fp); };

  k.prism(offsetRing(fp, 0.3), 0, PL, C.concrete);
  k.lift(PL, () => {
    shell(k, fp, [], { fl: FL, floors: FLOORS, wall: C.wall, trim: C.trim, roof: C.flatRoof, parapet: C.wall });
    windows(k, fp, { fl: FL, floors: FLOORS, glass: C.glass, trim: C.trim, frame: C.trim, pitch: 3.2, w: 1.5, hh: 1.45, shade: 0.3, minLen: 4,
      skip: (i, len) => isPorch(i) || (east(i) && len > 9) });
    k.edges(fp, (len, i) => {
      if (isPorch(i) || !east(i) || len <= 9) return;
      // a long east face: windows, and a grey bay standing out over the first and second floors
      const nb = Math.max(1, Math.round(len / 3.2)), p = len / nb, b0 = FL * 1.45, b1 = FL * 3 - 0.3;
      for (let f = 0; f < FLOORS; f++) {
        const inBay = f === 2, v = inBay ? 0.7 : 0, h = f * FL + (inBay ? 1.5 : 1.0);
        if (f === 1) continue;                                      // behind the bay's blank lower part
        if (!k.lod) { k.box(p * 0.25, len - p * 0.25, v - 0.02, v + 0.04, h, h + 1.4, C.glass); continue; }
        for (let j = 0; j < nb; j++) {
          const c = (j + 0.5) * p;
          k.box(c - 0.75, c + 0.75, v - 0.02, v + 0.05, h, h + 1.4, C.glass);
          if (k.lod > 1) { k.box(c - 0.03, c + 0.03, v + 0.05, v + 0.08, h, h + 1.4, C.trim); k.box(c - 0.75, c + 0.75, v + 0.05, v + 0.08, h + 0.9, h + 0.95, C.trim); }
        }
      }
      k.box(1.0, len - 1.0, 0, 0.7, b0, b1, C.grey);
      if (k.lod > 1) for (let u = 1.6; u < len - 1.2; u += (len - 3.2) / 2) k.box(u - 0.12, u + 0.12, 0, 0.6, b0 - 0.4, b0, C.grey);   // brackets
    });
  });

  // the entrance: door near the inside corner, canopy with the teal name board, pier, steps, ramp
  k.edges(fp, (len, i) => {
    if (!isPorch(i)) return;
    // the inside corner is the end of this face whose neighbour steps forward (+v)
    const p = fp[i], q = fp[(i + 1) % n], a = fp[(i - 1 + n) % n], z = fp[(i + 2) % n];
    const d0 = Math.hypot(p[0] - a[0], p[1] - a[1]), d1 = Math.hypot(z[0] - q[0], z[1] - q[1]);
    const cornerAtZero = corner0(k, fp, i);
    const X = (u) => (cornerAtZero ? u : len - u), dc = DOOR_OFF, D = Math.min(d0, d1, 2.6);
    const span = (u0, u1) => [Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1))];
    const bx = (u0, u1, v0, v1, h0, h1, col) => { const [s, e] = span(u0, u1); k.box(s, e, v0, v1, h0, h1, col); };
    const cw = Math.min(len, 6.4);                                                      // canopy length along the wall
    bx(0, len, 0, 0.05, PL, PL + 1.25, C.dado);
    bx(dc - 1.35, dc + 1.35, 0.05, 0.12, PL, PL + 2.75, C.timber);
    bx(dc - 1.2, dc + 1.2, 0.12, 0.15, PL + 0.08, PL + 2.15, C.glass);
    if (k.lod > 1) bx(dc - 0.03, dc + 0.03, 0.15, 0.17, PL + 0.08, PL + 2.15, C.timber);
    bx(0, cw, 0, D + 0.5, PL + 3.15, PL + 3.4, C.slab);                                 // canopy slab
    bx(-0.1, cw + 0.1, D + 0.5, D + 0.62, PL + 3.0, PL + 3.95, C.teal);                 // the name board
    if (k.lod) { bx(0.5, cw - 0.5, D + 0.62, D + 0.64, PL + 3.5, PL + 3.72, C.signText); bx(1.6, cw - 1.6, D + 0.62, D + 0.64, PL + 3.18, PL + 3.32, C.signText); }
    bx(0.05, 0.75, D - 0.2, D + 0.5, 0, PL + 3.15, C.clad);                             // stone-clad pier at the corner
    bx(0, cw, 0, D + 0.5, 0, PL, C.step);                                               // porch floor and steps
    bx(0.8, cw, D + 0.5, D + 0.85, 0, PL * 0.66, C.step);
    bx(0.8, cw, D + 0.85, D + 1.2, 0, PL * 0.33, C.step);
    if (len > cw + 1) {                                                                 // ramp along the wall, steel rails
      bx(cw, len - 0.3, 0.3, 1.7, 0, PL * 0.6, C.concrete);
      if (k.lod) for (const h of [0.55, 0.95]) bx(cw, len - 0.3, 1.66, 1.7, PL * 0.6 + h, PL * 0.6 + h + 0.04, C.steel);
    }
    { const [s, e] = span(-1, len + 2); k.box(s, e, D + 0.5, D + 9, 0, 0.05, C.paver); }   // hexagonal pavers in front
    // windows above the door
    for (let f = 1; f < FLOORS; f++) for (const u of [len * 0.25, len * 0.75]) bx(u - 0.75, u + 0.75, -0.02, 0.05, PL + f * FL + 1.0, PL + f * FL + 2.4, C.glass);
  });

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[porch[0] + 8, porch[1], 13]], C, { seed: 251 });
}

// Is the forward step (the inside corner) at the u = 0 end of edge i's frame? The frame runs
// from one end of the edge to the other with +v outwards; the end whose neighbouring corner
// lies on the +v side is the inside corner.
function corner0(k, fp, i) {
  const n = fp.length, p = fp[i], q = fp[(i + 1) % n], a = fp[(i - 1 + n) % n], z = fp[(i + 2) % n];
  const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
  let nx = dy / l, ny = -dx / l;
  if (inPoly([c[0] + nx * 0.5, c[1] + ny * 0.5], fp)) { nx = -nx; ny = -ny; }          // outward normal
  const out = (m, o) => (m[0] - o[0]) * nx + (m[1] - o[1]) * ny;
  const pIsCorner = out(a, p) > out(z, q);                                              // p's neighbour steps forward
  // the frame starts at p unless the kit swapped the edge; +v out means u = (-ny, nx) rotated: u x v = up
  const ux = ny, uy = -nx, fromP = (dx * ux + dy * uy) > 0;
  return pIsCorner === fromP;
}

export default { basis: 'pictures', id: 'w749179605', name: 'Microelectronics and Photonics Lab, ECE', origin: [-13.4, 236.6], deg: 0, build };
