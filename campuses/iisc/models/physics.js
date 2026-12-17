// Department of Physics (OSM w696136986, "New Physics Building"; the board over the door reads
// PHYSICAL SCIENCES), in the north-west. Evidence in ref/models.md.
//
// Seen (look-only, nothing kept):
// - physics.iisc.ac.in/about, the department's own picture of the main entrance (2024): a tall
//   plain portal of pale plaster, twice a door's height, on broad end piers, with a brown board in
//   metal letters, steps up to glazed timber doors, and through them the lawn behind.
// - YouTube 8FFqvCQmO4U "Physics Department || Indian Institute of Science Bangalore" (2021) and
//   xl04EmaouR8 "A short tour to physics department IISc" (2021), both walk-throughs: pale cream
//   plaster over a ground floor of pink-brown block stone; on the east face, beside the paved
//   cycle path, one-storey stone bays stand out from the wall, each with a window in a cream
//   surround; upper windows are dark, each beside a terracotta strip, with terracotta upright
//   bands and recesses; plain stair towers stand a storey above the roof; open bridges with cream
//   walls and red sheet roofs cross between the wings at two levels; a first-floor terrace paved in
//   red tile with a tiled shelter looks over the entrance drive; globe lamps on green posts.
// - The aerial (looked at, not traced, good to about 3 m): the OSM outline is a loose U, so the
//   plan is redrawn as a bar at the south-west, a bent block round the lawn (solar panels on its
//   west and north parts, a plain roof over the south-east corner), a wing running north, and a
//   low block with the portal on the east side. The north wing and the middle were moved about
//   10 m east of the first draft of this model, onto the roofs the aerial and OSM both show.
//   The wings north-west of the lawn are the Centre for High Energy Physics (chep.js).
//
// Storeys: the east face shows three in the videos (stone ground floor and two cream floors) and
// the towers four; OSM says levels=4. Three is used here, towers one more.
// Assumed: where exactly the towers and the bridges stand (put on roof bumps and link roofs of the
// aerial), the window rhythm, the faces of the south-west bar (not in any picture), that the
// plain south-east roof is the auditorium, and that the portal faces east (it fits the outline's
// east bump, the lawn seen through the door and the cycle path to its right; no picture names
// the side).
// Not in the map yet: models.html?m=physics.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, stone, shell, solar, wood, offsetRing } from './parts.js';

const FRAME = [-318, 392, -186, 522];
// plan, campus metres, rings clockwise
const SW = [[-291, 423], [-256, 434], [-252, 419], [-286, 408]];
const EAST = [[-250, 438], [-231, 443], [-229, 472], [-209.5, 470], [-212, 442], [-213, 424], [-228, 427], [-245, 420]];
const NORTH = [[-220.5, 505], [-202.5, 502], [-208.5, 470.5], [-225.5, 473]];
const TERRACE = [[-211, 463], [-203.5, 462], [-204.5, 450.5], [-212, 451]];        // one storey, its roof the terrace
const SOLAR = [[[-250, 438], [-231, 443], [-228, 427], [-245, 420]], [[-229, 470], [-210, 468], [-212, 444], [-231, 445]]];
const DOOR = [-212, 445.3], DOOR_TO = [-212.3, 441];                               // the portal stands out east of this point
const TOWERS = [[-224.5, 489], [-273, 429], [-230.5, 468.5]];
const BRIDGES = [[[-246, 469.5], [-229.5, 470.5], 2], [[-255.5, 434.5], [-255.5, 452], 2]];   // from, to, levels
const PATH = [[-201.5, 502.5], [-198.5, 502], [-205, 451], [-208, 451.5]];
const LAWN = [[-249, 441.5], [-233, 446], [-232, 466], [-246, 462]];
const FL = 3.8, FLOORS = 3, P = 0.3;
const COL = { cream: '#ece2cb', stone: '#9c8580', terra: '#c4673f', sheet: '#b5523d', board: '#6b4a3a', metal: '#d9d6cc', post: '#2f6b57' };

const quad = (k, u0, u1, v, h0, h1, colour) => k.poly([[u0, v, h0], [u1, v, h0], [u1, v, h1], [u0, v, h1]], colour, [(u0 + u1) / 2, v - 1, h0]);
// a frame from p towards q: u along it, +v on its left
const run = (k, p, q, fn) => k.frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, () => fn(Math.hypot(q[0] - p[0], q[1] - p[1])));

// Window bays on the faces of a ring: ground floor windows in cream surrounds set in the stone,
// upper windows dark, each beside a terracotta strip. skip: edges left blank; bays: edges that
// get the stone bays standing out of the wall.
function faces(k, C, ring, { skip = [], bays = [] } = {}) {
  k.edges(ring, (len, i) => {
    if (len < 5 || skip.includes(i)) return;
    const n = Math.max(1, Math.round(len / 3.7)), p = len / n, bay = bays.includes(i);
    for (let f = 0; f < FLOORS; f++) {
      const h = f * FL;
      if (!k.lod) { quad(k, p * 0.3, len - p * 0.3, 0.04, h + 1.1, h + 2.5, C.glass); continue; }
      for (let j = 0; j < n; j++) {
        const c = (j + 0.5) * p;
        if (f === 0) {
          if (bay && j % 3 === 1) continue;                                   // a stone bay stands here
          if (k.lod > 1) quad(k, c - 0.95, c + 0.95, 0.03, h + 0.85, h + 2.75, COL.cream);
          quad(k, c - 0.6, c + 0.6, 0.05, h + 1.05, h + 2.55, C.glass);
          continue;
        }
        quad(k, c - 0.75, c + 0.55, 0.04, h + 1.0, h + 2.5, C.glass);
        if (k.lod > 1) k.box(c + 0.55, c + 0.95, 0, 0.14, h + 0.7, h + 2.8, COL.terra); else quad(k, c + 0.55, c + 0.95, 0.04, h + 0.7, h + 2.8, COL.terra);
      }
    }
    if (bay) for (let j = 1; j < n; j += 3) {
      const c = (j + 0.5) * p;
      k.box(c - 2.3, c + 2.3, 0, 1.5, -P, FL + 0.3, COL.stone);
      k.box(c - 2.4, c + 2.4, 0, 1.6, FL + 0.3, FL + 0.45, C.concrete);
      quad(k, c - 1.1, c + 1.1, 1.53, 0.8, 2.9, COL.cream); quad(k, c - 0.7, c + 0.7, 1.55, 1.0, 2.7, C.glass);
      if (k.lod) k.box(c + 2.5, c + 2.95, 0, 0.16, FL + 0.3, FL * FLOORS, COL.terra);   // the upright band beside it
    }
  });
}

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  stone(k, COL.stone);
  const L = (r) => r.map(toLocal), sw = L(SW), east = L(EAST), north = L(NORTH), terrace = L(TERRACE);
  const o = { fl: FL, floors: FLOORS, wall: COL.cream, base: COL.stone, trim: C.trim, roof: C.flatRoof, parapet: COL.cream };
  const top = P + FL * FLOORS;
  for (const r of [sw, east, north]) k.prism(offsetRing(r, 0.4), 0, P, COL.stone);
  k.lift(P, () => {
    for (const r of [sw, east, north]) shell(k, r, [], o);
    faces(k, C, sw);
    faces(k, C, east, { skip: [2] });
    faces(k, C, north, { skip: [2], bays: [1] });
  });
  for (const r of SOLAR) solar(k, L(r), [], top, C.solar);

  // stair towers: plain, a storey above the roof, small openings
  for (const t of TOWERS) {
    const [u, v] = toLocal(t), th = top + 3.2;
    k.box(u - 2.6, u + 2.6, v - 2.6, v + 2.6, 0, th, COL.cream);
    k.box(u - 2.75, u + 2.75, v - 2.75, v + 2.75, th, th + 0.2, C.trim);
    if (k.lod) for (let f = 1; f <= FLOORS; f++) { const h = P + f * FL + 0.9; k.box(u - 0.35, u + 0.35, v - 2.64, v + 2.64, h, h + 1.1, C.glass); k.box(u - 2.64, u + 2.64, v - 0.35, v + 0.35, h, h + 1.1, C.glass); }
  }

  // open bridges between the wings: cream walls, a red sheet roof over each level
  for (const [p, q, levels] of BRIDGES) run(k, toLocal(p), toLocal(q), (len) => {
    for (let f = 1; f <= levels; f++) {
      const h = P + f * FL;
      k.box(0, len, -1.7, 1.7, h - 0.3, h, COL.cream);
      for (const s of [-1, 1]) k.box(0, len, s * 1.7 - 0.08, s * 1.7 + 0.08, h, h + 1.0, COL.cream);
      k.box(-0.2, len + 0.2, -2.3, 2.3, h + 2.95, h + 3.1, COL.sheet);
      if (k.lod > 1) for (let u = 1.5; u < len - 1; u += 3) for (const s of [-1, 1]) k.box(u - 0.25, u + 0.25, s * 1.8 - 0.02, s * 1.8 + 0.02, h + 0.35, h + 0.6, COL.terra);   // the small openings in the walls
    }
  });

  // the low block north of the portal: stone, its roof the first-floor terrace with a tiled shelter
  k.prism(terrace, 0, P + FL, COL.stone);
  k.prism(offsetRing(terrace, 0.1), P + FL, P + FL + 0.9, COL.cream, [offsetRing(terrace, -0.2)]);
  k.flat(offsetRing(terrace, -0.2), P + FL + 0.06, C.pave);
  if (k.lod) {
    const [u, v] = toLocal([-207.5, 458.5]), h = P + FL;
    for (const [du, dv] of [[-2.4, -2.6], [2.4, -2.6], [2.4, 2.6], [-2.4, 2.6]]) k.box(u + du - 0.1, u + du + 0.1, v + dv - 0.1, v + dv + 0.1, h, h + 2.6, C.trim);
    k.roof(u - 2.9, u + 2.9, v - 3.1, v + 3.1, h + 2.6, h + 3.7, 'v', COL.sheet, { hipA: 2.4, hipB: 2.4, over: 0.3 });
  }

  // the main entrance: the tall portal on the east side, the board on its front
  run(k, toLocal(DOOR), toLocal(DOOR_TO), () => {          // u south along the wall, +v east, out of the building
    const W = 4.9, D = 9.2, H0 = 4.7, H1 = 6.7;
    k.box(-W, W, 0, D, 0, 0.5, COL.cream);                                                   // the porch floor
    for (let s = 0; s < 3; s++) k.box(-2.6, 2.6, D + s * 0.35, D + (s + 1) * 0.35, 0, 0.5 - (s + 1) * 0.12, C.pave);
    for (const s of [-1, 1]) {
      k.box(s * W - (s > 0 ? 1.0 : 0), s * W + (s > 0 ? 0 : 1.0), D - 0.9, D, 0, H0, COL.cream);   // front piers
      if (k.lod) k.box(s * (W - 1.0) - 0.06, s * (W - 1.0) + 0.06, D - 0.9, D - 0.5, 0.5, H0, COL.terra);
      k.box(s * W - (s > 0 ? 0.5 : 0), s * W + (s > 0 ? 0 : 0.5), 0, 0.8, 0, H0, COL.cream);       // where it meets the wall
    }
    k.box(-W, W, 0, D, H0, H1, COL.cream);                                                   // the deep head of the portal
    k.box(-W - 0.1, W + 0.1, -0.1, D + 0.1, H1, H1 + 0.15, C.trim);
    quad(k, -2.2, 2.2, 0.06, 0.5, 3.3, C.glass);                                             // the doors
    if (k.lod) { k.box(-2.3, 2.3, 0.02, 0.1, 3.3, 3.45, C.door); for (const u of [-2.25, -0.75, 0.75, 2.25]) k.box(u - 0.06, u + 0.06, 0.02, 0.1, 0.5, 3.3, C.door); }
    k.box(-2.7, 2.7, D, D + 0.1, H0 + 0.55, H0 + 1.5, COL.board);
    if (k.lod > 1) k.text('PHYSICAL SCIENCES', 0, H0 + 0.85, 0.36, D + 0.1, 0.04, COL.metal, 0.8);
    else if (k.lod) quad(k, -2.3, 2.3, D + 0.12, H0 + 0.85, H0 + 1.2, COL.metal);
  });

  // the paved cycle path along the east face with its globe lamps, and the lawn inside
  k.flat(L(PATH), 0.04, C.pave);
  k.flat(L(LAWN), 0.04, C.lawn);
  if (k.lod > 1) for (let i = 0; i < 5; i++) { const [u, v] = toLocal([-203.2 - i * 1.25, 496 - i * 9.5]); k.cyl(u, v, 0, 2.6, 0.06, 0.06, COL.post, 6); k.sphere(u, v, 2.85, 0.36, C.trim, 8, 6); }

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [sw, east, north, terrace, L(PATH)], [[...toLocal([-241, 455]), 11], [...toLocal([-197, 445]), 13], [...toLocal([-258, 470]), 26]], C, { seed: 211 });
}

export default { basis: 'pictures', id: 'w696136986', name: 'Department of Physics', origin: [-239, 441.9], deg: 0, build };
