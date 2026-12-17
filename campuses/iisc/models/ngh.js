// New Girls Hostel (NGH, OSM w314078500): the tall girls' hostel south of U Block, a sister of
// the New Boys Hostel. Evidence in ref/models.md.
// Six storeys of 3.2 m: Google Open Buildings 2.5D (2023, CC BY 4.0) median 19.5 m with 78% of
// the roof seen; OSM says 6 levels, 20 m.
// A 2021 room video (looked at, not kept) shows rooms with a balcony each (about 1.2 x 3 m,
// terracotta floor tiles, dark steel railings, dark window frames) and cream outer walls.
// The aerial (looked at, not traced) shows flat terracotta roofs with pale parapets and rows of
// solar panels, a square court of trees inside the middle block that OSM's outline leaves out,
// and a grey gridded canopy over the notch on the north side.
// Not in the map yet: dev/model.html?m=ngh.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, balconyBlock, solar, tree, wood, inPoly, offsetRing } from './parts.js';

const G = { id: 'w314078500', origin: [-173.19, -500.72] };
const FRAME = [-232, -556, -118, -446];
const COURT = [[-180.5, -501], [-165.5, -501], [-165.5, -485], [-180.5, -485]];   // the court of trees (aerial), missing in OSM
const CANOPY = [-191.5, -478, -174, -467.5];                                        // x0 y0 x1 y1: the gridded canopy over the north notch
const FLOORS = 6, FL = 3.2;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const fp = b.footprint.map(toLocal), court = COURT.map(toLocal);
  const holes = court.every((p) => inPoly(p, fp)) ? [court] : [];
  const top = balconyBlock(k, fp, holes, { floors: FLOORS, fl: FL, wall: C.buff, back: C.tan, base: C.concrete, tower: C.buff, trim: C.trim, roof: C.tile,
    rail: C.rail, door: C.door, glass: C.glass, vent: C.vent, short: 6.5 });
  solar(k, fp, holes, top, C.solar);
  if (k.lod) k.edges(fp, (len) => { if (len >= 6.5 || len < 2.6) return; k.cyl(len / 2, -1.8, top + 2.75, top + 3.8, 0.6, 0.6, C.tank, 8); });   // tanks on the towers
  for (const h of holes) {
    k.flat(offsetRing(h, -1.2), 0.05, C.pave);
    const us = h.map((p) => p[0]), vs = h.map((p) => p[1]), cu = (Math.min(...us) + Math.max(...us)) / 2, cv = (Math.min(...vs) + Math.max(...vs)) / 2;
    tree(k, cu - 2.5, cv + 1.5, 0.8, C, 1); tree(k, cu + 3, cv - 2.5, 0.65, C, 2);
  }
  // the canopy over the north notch: a grid of pale beams on posts, two storeys up (height assumed)
  {
    const [a0, b0] = toLocal([CANOPY[0], CANOPY[1]]), [a1, b1] = toLocal([CANOPY[2], CANOPY[3]]), h = 2 * FL;
    k.box(a0, a1, b0, b1, 0, 0.05, C.paver);
    for (const u of [a0 + 0.3, a1 - 0.3]) for (const v of [b0 + 0.3, b1 - 0.3]) k.box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, 0, h, C.trim);
    for (let u = a0; u <= a1 + 0.01; u += k.lod ? (a1 - a0) / 8 : (a1 - a0) / 3) k.box(u - 0.1, u + 0.1, b0, b1, h, h + 0.4, C.trim);
    if (k.lod) for (let v = b0; v <= b1 + 0.01; v += (b1 - b0) / 4) k.box(a0, a1, v - 0.1, v + 0.1, h + 0.1, h + 0.4, C.trim);
  }
  // the lawn west of the middle block (aerial)
  { const [a0, b0] = toLocal([-218, -512]), [a1, b1] = toLocal([-198, -492]); k.box(a0, a1, b0, b1, 0, 0.03, C.lawn); }
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [offsetRing(fp, 3)], [[...toLocal([-208, -502]), 12], [...toLocal([-183, -472]), 12]], C, { seed: 97, step: 13 });
}

export default { basis: 'pictures', id: G.id, name: 'New Girls Hostel', origin: G.origin, deg: 0, build };
