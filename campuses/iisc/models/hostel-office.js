// Hostel Office (OSM w1293934506): built as the Common Dining Hall and auditorium, designed by
// Otto Koenigsberger (commissioned 1942), now the Students' Hostel Office and a CCE lecture hall.
// Source: IISc Connect, "Neither Indian Nor European, But Something New" (Oct 2018,
// connect.iisc.ac.in/2018/10/neither-indian-nor-european-but-something-new/). Looked at, nothing kept:
// - Its ground plan and long section (IISc archives): a wedge-shaped hall, the stage at the narrow
//   end, a lobby block across the wide curved end, kitchens in wings either side of the lobby.
//   The hall roof climbs from about 6 m over the stage to a ridge of about 10.5 m near the wide
//   end, then drops steeply to the lobby block. Columns and a block of tall doors on each side.
// - Its photo of the building today: a white two-storey flat-roofed block with red trim and a
//   red box sunshade round each window; beside it a curved two-storey front with groups of slit
//   windows under a curved sloping red band, the door (red, under a small name canopy) in the
//   corner between them; behind, the hall's tall pale wall, white columns with red-brown doors
//   between them above broad steps.
// - Video "IISc Canteen | ... Sarvam-Nesara-Kabini" (youtube DpyfFHXyTLs, 2023): south of the
//   building a stone-paved yard with round stone tree planters; on its west side Kabini canteen,
//   a white one-storey wing with a red tiled edge and its name on a timber gable on two posts,
//   reaching south to E-Block; on the yard's north-east a white two-storey end with an outside
//   stair. The text sources say the old kitchen wings are now Kabini and Nesara.
// - The aerial (not traced): the wide end is the west one. Red roofs: the hall roof with its
//   curved ridge about 7 m from the west end, low roofs on the west, a two-storey wing with a
//   curved east face across the narrow east end (not on the 1942 plan: a later addition).
// Fixed from this: the hall is one tall room, not one storey with a small roof; the east wing is
// two storeys; the Kabini wing, which OSM leaves out, is added.
// Assumed: all heights but the section's; that the photo was taken from the north-east (so the
// flat-roofed block is the east wing's north end): no name board fixes it; where on the hall's
// sides the columns stand (and that the south side has them too, as on the plan); the west
// lobby block's present look; the Kabini wing's width (it is under trees) and windows.
// Not in the map yet: models.html?m=hostel-office.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, stone, tree, wood, offsetRing } from './parts.js';

const H = { id: 'w1293934506', origin: [-70.9, -498.77] };
const FRAME = [-104, -532, -38, -478];
// the hall: wide end west, narrow end east (campus metres)
const HALL = [[-81, -488.5], [-81, -506.4], [-60, -503.1], [-60, -496.4]];
const RIDGE_X = -74, H_EAST = 6.2, H_RIDGE = 10.5, H_WEST = 8;
// the lobby block across the wide end: the outline's west arc
const WEST = [[-85.4, -487], [-87.2, -491.1], [-88.3, -495.4], [-88.6, -499.4], [-88.3, -503.5], [-87.3, -507.4], [-81, -506.4], [-81, -488.5]];
// the east wing: a square block at the north, a curved front south of it
const BLOCK = [[-56.6, -490.1], [-49.9, -493], [-52.4, -498.6], [-59.4, -496.6]];
const ARC0 = [-53.2, -498.4], ARC1 = [-51.2, -508.1], BULGE = 1.3;
const KABINI = [[-90, -507.6], [-80.5, -506.6], [-80.5, -529.3], [-90, -529.3]];
const YARD = [[-80.5, -507], [-61, -504], [-58, -511], [-57, -527], [-80.5, -528.5]];
const PLANTERS = [[-74, -513], [-66, -520], [-73, -523.5]];
const FL = 3.3;

// run fn(len) on the segment p -> q: u along it, +v to its left
const seg = (k, p, q, fn) => k.frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, () => fn(Math.hypot(q[0] - p[0], q[1] - p[1])));

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const red = C0.hofficeRed || '#a9473d', hallWall = C0.hofficeHall || '#e6eaea', doorRed = C0.hofficeDoor || '#8f4a3c';
  stone(k, C.granite);
  const L = (r) => r.map(toLocal);
  const hall = L(HALL), west = L(WEST), block = L(BLOCK), kab = L(KABINI), yard = L(YARD);
  const [NW, SW, SE, NE] = hall;
  const fine = k.lod > 1;

  // ---- the hall: tall walls under a roof of two slopes, the ridge near the wide end
  const ru = toLocal([RIDGE_X, 0])[0], t = (ru - NW[0]) / (NE[0] - NW[0]);
  const RN = [ru, NW[1] + (NE[1] - NW[1]) * t], RS = [ru, SW[1] + (SE[1] - SW[1]) * t];
  const mid = [(NW[0] + SE[0]) / 2, (NW[1] + SE[1]) / 2, 3];
  const P = (p, h) => [p[0], p[1], h];
  k.poly([P(NW, 0), P(NE, 0), P(NE, H_EAST), P(RN, H_RIDGE), P(NW, H_WEST)], hallWall, mid);
  k.poly([P(SW, 0), P(SE, 0), P(SE, H_EAST), P(RS, H_RIDGE), P(SW, H_WEST)], hallWall, mid);
  k.poly([P(NE, 0), P(SE, 0), P(SE, H_EAST), P(NE, H_EAST)], hallWall, mid);
  k.poly([P(NW, 0), P(SW, 0), P(SW, H_WEST), P(NW, H_WEST)], hallWall, mid);
  const out = (p, d) => { const c = [(NW[0] + SE[0]) / 2, (RN[1] + RS[1]) / 2]; return [p[0], p[1] + Math.sign(p[1] - c[1]) * d]; };   // eaves over the side walls
  const low = [mid[0], mid[1], 0];
  k.poly([P(out(RN, 0.6), H_RIDGE), P(out(RS, 0.6), H_RIDGE), P([SE[0] + 0.5, out(SE, 0.6)[1]], H_EAST - 0.15), P([NE[0] + 0.5, out(NE, 0.6)[1]], H_EAST - 0.15)], C.tile, low);
  k.poly([P(out(RN, 0.6), H_RIDGE), P(out(RS, 0.6), H_RIDGE), P(out(SW, 0.6), H_WEST), P(out(NW, 0.6), H_WEST)], C.tile, low);
  // each side: white columns the height of two storeys, red-brown doors between, broad steps
  const side = (p, q) => seg(k, p, q, (len) => {
    const u0 = len * 0.12, u1 = len * 0.58, n = 4;
    k.box(u0 - 0.6, u1 + 0.6, 0, 2.6, 0, 0.3, C.paver);
    for (let s = 0; s < 2; s++) k.box(u0 - 0.6, u1 + 0.6, 2.6 + s * 0.4, 3.0 + s * 0.4, 0, 0.2 - s * 0.1, C.paver);
    k.box(u0, u1, -0.02, 0.06, 0.3, 5.0, C.trim);
    for (let i = 0; i < n; i++) {
      const a = u0 + (u1 - u0) * i / n, w = (u1 - u0) / n;
      k.box(a + 0.3, a + w - 0.3, 0.02, 0.1, 0.3, 2.6, doorRed);
      if (k.lod) k.box(a + 0.3, a + w - 0.3, 0.02, 0.1, 2.8, 4.7, C.glass);
    }
    for (let i = 0; i <= n; i++) k.cyl(u0 + (u1 - u0) * i / n, 1.6, 0.3, 5.2, 0.2, 0.2, C.trim, fine ? 12 : 6);
    k.box(u0 - 0.4, u1 + 0.4, 0, 2.0, 5.2, 5.45, C.trim);
  });
  side(NW, NE); side(SE, SW);

  // ---- the lobby block across the wide (west) end, under low red roofs
  k.prism(west, 0, 5.0, C.white);
  k.prism(offsetRing(west, 0.35), 5.0, 5.25, C.tile);
  k.prism(offsetRing(west, -0.6), 5.25, 5.5, C.tile);
  if (k.lod) k.edges(west, (len, i) => { if (i > 4 || len < 3) return; k.box(len / 2 - 0.7, len / 2 + 0.7, -0.02, 0.05, 1.1, 2.6, C.glass); });

  // ---- the east wing (two storeys): the flat-roofed block, then the curved front
  const top = FL * 2;
  k.prism(block, 0, top + 0.7, C.white);
  k.prism(offsetRing(block, 0.1), top + 0.7, top + 0.85, red);
  k.flat(offsetRing(block, -0.25), top + 0.86, C.flatRoof);
  const sunWin = (c, f) => {                                            // a window in its red box sunshade
    k.box(c - 0.75, c + 0.75, -0.02, 0.05, f * FL + 0.9, f * FL + 2.5, C.glass);
    if (!k.lod) return;
    k.box(c - 1.0, c + 1.0, 0, 0.55, f * FL + 2.6, f * FL + 2.78, red);
    k.box(c + 0.85, c + 1.0, 0, 0.55, f * FL + 0.8, f * FL + 2.6, red);
    if (fine) k.box(c - 0.03, c + 0.03, 0.05, 0.08, f * FL + 0.9, f * FL + 2.5, C.trim);
  };
  k.edges(block, (len, i) => { if (i === 3) return; for (let f = 0; f < 2; f++) for (const c of len > 7 ? [len * 0.22, len * 0.78] : [len * 0.3]) sunWin(c, f); });
  const a0 = toLocal(ARC0), a1 = toLocal(ARC1), nA = fine ? 10 : k.lod ? 6 : 4;
  const dx = a1[0] - a0[0], dy = a1[1] - a0[1], dl = Math.hypot(dx, dy), nx = -dy / dl, ny = dx / dl, sgn = nx > 0 ? 1 : -1;   // bulge east
  const arc = Array.from({ length: nA + 1 }, (_, i) => { const s = i / nA, bow = 4 * s * (1 - s) * BULGE * sgn; return [a0[0] + dx * s + nx * bow, a0[1] + dy * s + ny * bow]; });
  const front = [...arc, toLocal([-58.8, -510.3]), toLocal([-60.2, -503.1]), SE, NE, block[3], block[2]];
  k.prism(front, 0, top, C.white);
  k.prism(offsetRing(front, -0.2), top, top + 0.3, C.tile);
  for (let i = 0; i < nA; i++) seg(k, arc[i], arc[i + 1], (len) => {          // +v east, out of the curved wall
    k.box(-0.05, len + 0.05, 0, 0.45, top - 0.5, top - 0.25, red);            // the sloping red band, as two steps
    k.box(-0.05, len + 0.05, 0, 0.85, top - 0.25, top, red);
    if (!k.lod || i % 2) return;
    for (let f = 0; f < 2; f++) for (let j = -1; j <= 1; j++) k.box(len / 2 + j * 0.55 - 0.14, len / 2 + j * 0.55 + 0.14, -0.02, 0.05, f * FL + 1.2, f * FL + 2.3, C.glass);
  });
  // the door in the corner between the block and the curved front, under its name canopy
  seg(k, arc[0], arc[1], () => {
    k.box(-0.3, 1.7, 0, 1.8, 0, 0.2, C.paver);
    k.box(0.2, 1.3, -0.02, 0.08, 0.2, 2.4, red);
    k.box(-0.2, 1.8, 0, 1.3, 2.6, 2.75, red);
    k.box(-0.1, 1.7, 1.2, 1.3, 2.75, 3.2, C.trim);                            // the name, as a plain board
  });
  // the outside stair on the wing's south end (video)
  seg(k, toLocal([-51.2, -508.1]), toLocal([-58.8, -510.3]), (len) => {
    for (let s = 0; s < 8; s++) k.box(1 + s * 0.55, 1.55 + s * 0.55, 0, 1.1, 0, (s + 1) * FL / 8, C.concrete);
    k.box(5.4, 6.9, 0, 1.1, FL - 0.15, FL, C.concrete);
    k.box(5.6, 6.5, -0.02, 0.06, FL, FL + 2.1, red);
    k.box(5.4, 6.9, 0, 1.0, FL + 2.3, FL + 2.42, red);
    if (k.lod) k.box(1, 6.9, 1.05, 1.1, 0.9, FL + 0.9, C.rail);
  });

  // ---- Kabini canteen: the white wing south of the wide end, reaching to E-Block
  k.prism(kab, 0, 3.6, C.white);
  k.prism(offsetRing(kab, 0.3), 3.6, 3.85, red);
  k.prism(offsetRing(kab, 0.05), 3.85, 4.1, red);
  k.flat(offsetRing(kab, -0.3), 4.11, C.tile);
  seg(k, kab[1], kab[2], (len) => {                                     // its east face, on the yard
    if (k.lod) for (let u = 1.5; u < len - 1; u += 2.4) if (Math.abs(u - len * 0.72) > 2) k.box(u - 0.5, u + 0.5, -0.02, 0.05, 1.2, 2.2, C.glass);
    const c = len * 0.72;
    k.box(c - 0.9, c + 0.9, -0.02, 0.07, 0, 2.3, C.darkGlass);
    for (const s of [-1, 1]) k.box(c + s * 2.2 - 0.07, c + s * 2.2 + 0.07, 2.9, 3.04, 0, 3.0, C.frame);
    k.roof(c - 2.4, c + 2.4, 0.1, 3.2, 3.0, 4.2, 'v', C.tile, { gable: C.door, over: 0.3 });
    k.box(c - 1.9, c + 1.9, 3.5, 3.6, 3.05, 3.5, C.tank);               // the name board on the gable
    if (k.lod) k.box(c - 1.6, c + 1.6, 3.6, 3.62, 3.18, 3.36, '#e3b23c');
  });

  // ---- the yard: stone paving, round stone planters with a tree in each
  k.flat(yard, 0.04, C.paver);
  PLANTERS.map(toLocal).forEach(([u, v], i) => { k.cyl(u, v, 0, 0.5, 2.2, 2.2, C.granite, fine ? 20 : 10); k.cyl(u, v, 0.5, 0.55, 1.9, 1.9, C.earth, fine ? 20 : 10); tree(k, u, v, 0.9, C, i); });

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [hall, west, front, block, kab, yard], [[NW[0] + 6, NW[1] + 6, 7], [block[1][0] + 4, block[1][1], 9], [arc[nA >> 1][0] + 5, arc[nA >> 1][1], 8]], C, { seed: 357 });
}

export default { basis: 'pictures', id: H.id, name: 'Hostel Office', origin: H.origin, deg: 0, build };
