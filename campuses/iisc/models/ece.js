// Department of Electrical Communication Engineering (OSM w37947999). Evidence in ref/models.md.
// The aerial (looked at, not traced) matches the OSM outline: an E-shaped block opening west,
// white flat roof with solar panels over the spine and the southern arm, a porch roof in the
// middle of the east face and a round pond in the garden east of it.
//
// Seen in the department's own pictures of its front (looked at, not kept: ece.iisc.ac.in home
// page banner "01-ece-building", 2026, and "building - Copy", 2021; both show the name board and
// the round lily pond, so they are this building's east face):
// two tall storeys of buff-grey dressed granite blocks, stone parapet, no plaster. Upper floor:
// single maroon timber windows about 2.6 m apart under one long thin sunshade with a green edge.
// In the middle a bay about 8.5 m wide stands a little forward and above the parapet: glazed
// double door between two plaques, a flat white canopy whose green fascia carries the name in
// white letters, above it a triple window between two narrow ones with pale pilasters running up
// to the top, and the blue ECE emblem (newer picture only). Steps down to a path, a row of small
// trees hiding the ground floor, and the lily pond with a pale kerb straight ahead.
// Two storeys also agree with the OSM height (8 m).
//
// Still assumed: the ground-floor windows (behind the trees) and every face but the east one
// are taken to be like the east wings; the pond's size (aerial, good to a few metres); the white
// iron fence between garden and pond is left out.
// Not in the map yet: models.html?m=ece.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { ringArea, PAT } from '../../../src/world3d/landmarks/kit.js';
import { hostelColours, shell, solar, wood, tree, offsetRing, circle } from './parts.js';

const FL = 3.9, FLOORS = 2, PLINTH = 0.45, PAR = 0.9;
const DOOR = [40, 238], POND = [57, 238], POND_R = 3.6;   // campus metres, from the aerial
const FRAME = [-8, 190, 62, 284];
const PITCH = 2.6, WIN = 1.2, WH = 1.65, SILL = 1.05, BAY = 4.25;   // window rhythm; half width of the middle bay

// Run fn(len, c, i) in the frame of the edge of `ring` nearest to d; c is d's place along it.
function onEdge(k, ring, d, fn) {
  const n = ring.length, swap = ringArea(ring) > 0;
  let pick = 0, best = Infinity;
  for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], dd = Math.hypot((p[0] + q[0]) / 2 - d[0], (p[1] + q[1]) / 2 - d[1]); if (dd < best) { best = dd; pick = i; } }
  let c = 0;
  { let p = ring[pick], q = ring[(pick + 1) % n]; if (swap) [p, q] = [q, p]; const len = Math.hypot(q[0] - p[0], q[1] - p[1]); c = ((d[0] - p[0]) * (q[0] - p[0]) + (d[1] - p[1]) * (q[1] - p[1])) / len; }
  if (fn) k.edges(ring, (len, i) => { if (i === pick) fn(len, c); });
  return { pick, c };
}

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, stone: C0.eceStone || '#b4af9d', pale: C0.ecePale || '#cfcbb9', maroon: C0.eceWindow || '#7b3a31', green: C0.eceGreen || '#2f7f5e',
    canopy: C0.eceCanopy || '#eeece4', blue: C0.eceBlue || '#3f6fc9', water: C0.eceWater || '#4f6f62', kerb: C0.eceKerb || '#b9d3c6', lily: C0.eceLily || '#7fae5c' };
  k.pattern(C.stone, PAT.blocks);
  const fp = b.footprint.map(toLocal), door = toLocal(DOOR), pond = toLocal(POND);
  const top = FL * FLOORS, { pick, c } = onEdge(k, fp, door);

  k.prism(offsetRing(fp, 0.3), 0, PLINTH, C.stone);
  k.lift(PLINTH, () => {
    shell(k, fp, [], { fl: FL, floors: FLOORS, wall: C.stone, trim: C.stone, roof: C.whiteRoof, par: PAR });
    // maroon timber windows on both floors; one long green-edged sunshade over the upper ones
    k.edges(fp, (len, i) => {
      if (len < 3) return;
      const n = Math.max(1, Math.round(len / PITCH)), p = len / n, inBay = (u) => i === pick && Math.abs(u - c) < BAY + 0.5;
      for (let f = 0; f < FLOORS; f++) {
        const h = f * FL + SILL;
        if (!k.lod) {
          if (i === pick) { k.box(p * 0.3, c - BAY - 0.6, -0.02, 0.04, h, h + WH, C.maroon); k.box(c + BAY + 0.6, len - p * 0.3, -0.02, 0.04, h, h + WH, C.maroon); }
          else k.box(p * 0.3, len - p * 0.3, -0.02, 0.04, h, h + WH, C.maroon);
          continue;
        }
        for (let j = 0; j < n; j++) {
          const u = (j + 0.5) * p;
          if (inBay(u)) continue;
          k.box(u - WIN / 2, u + WIN / 2, -0.02, 0.05, h, h + WH, C.maroon);
          if (k.lod > 1) {
            for (const s of [-1, 1]) k.box(u + s * 0.3 - 0.22, u + s * 0.3 + 0.22, 0.05, 0.07, h + 0.12, h + WH - 0.12, C.glass);
            k.box(u - WIN / 2 - 0.1, u + WIN / 2 + 0.1, 0, 0.1, h - 0.1, h, C.pale);
          }
        }
      }
      if (len < 6) return;
      const hs = FL + SILL + WH + 0.2;
      const shade = (u0, u1) => { if (u1 - u0 < 1) return; k.box(u0, u1, 0, 0.55, hs, hs + 0.07, C.canopy); k.box(u0, u1, 0.55, 0.6, hs - 0.03, hs + 0.09, C.green); };
      if (i === pick) { shade(0.3, c - BAY); shade(c + BAY, len - 0.3); } else shade(0.3, len - 0.3);
    });
    // the middle bay of the east face: forward of the wall and above the parapet
    onEdge(k, fp, door, (len, cc) => {
      const D = 0.5, bt = top + PAR + 0.55;
      k.box(cc - BAY, cc + BAY, -0.2, D, 0, bt, C.stone);
      k.box(cc - 1.05, cc + 1.05, D, D + 0.06, 0, 2.55, C.maroon);                            // door frame
      k.box(cc - 0.9, cc + 0.9, D + 0.06, D + 0.09, 0.05, 2.1, C.darkGlass);
      if (k.lod > 1) for (const s of [-1, 1]) k.box(cc + s * 1.9 - 0.4, cc + s * 1.9 + 0.4, D, D + 0.05, 1.2, 1.75, C.brownRail);   // plaques
      // canopy: white slab, green fascia with the name in white
      k.box(cc - 3.6, cc + 3.6, D, D + 3.2, 3.05, 3.25, C.canopy);
      k.box(cc - 3.6, cc + 3.6, D + 3.2, D + 3.32, 3.0, 3.5, C.green);
      if (k.lod > 1) k.text('ELECTRICAL COMMUNICATION ENGINEERING', cc, 3.13, 0.24, D + 3.32, 0.03, C.signText, 0.72);
      else if (k.lod) k.box(cc - 3.2, cc + 3.2, D + 3.32, D + 3.35, 3.15, 3.35, C.signText);
      // upper floor: a triple window between two narrow ones, pale pilasters up to the top
      const h = FL + SILL - 0.1, wh = WH + 0.3;
      k.box(cc - 2.9, cc + 2.9, D, D + 0.12, h - 0.14, h, C.pale);
      for (const [u0, u1] of [[-2.85, -2.05], [-1.5, 1.5], [2.05, 2.85]]) {
        k.box(cc + u0, cc + u1, D, D + 0.05, h, h + wh, C.maroon);
        if (k.lod) k.box(cc + u0 + 0.1, cc + u1 - 0.1, D + 0.05, D + 0.07, h + 0.1, h + wh - 0.1, C.glass);
      }
      if (k.lod > 1) for (const u of [-0.5, 0.5]) k.box(cc + u - 0.04, cc + u + 0.04, D + 0.07, D + 0.09, h, h + wh, C.maroon);
      if (k.lod) for (const s of [-1, 1]) k.box(cc + s * 1.78 - 0.17, cc + s * 1.78 + 0.17, D, D + 0.14, h, bt, C.pale);
      // the emblem: blue bars either side of the letters
      if (k.lod > 1) k.text('ECE', cc, h + wh + 0.5, 0.55, D + 0.05, 0.04, C.blue);
      else if (k.lod) k.box(cc - 1.2, cc + 1.2, D, D + 0.05, h + wh + 0.5, h + wh + 1.05, C.blue);
    });
  });

  // steps, the path to the pond, the pond, and the small trees along the front
  onEdge(k, fp, door, (len, cc) => {
    for (let s = 0; s < 3; s++) k.box(cc - 1.6, cc + 1.6, 0.5 + s * 0.4, 0.9 + s * 0.4, 0, PLINTH * (1 - s / 3), C.stone);
    if (k.lod) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) tree(k, cc + s * (BAY + 2.2 + j * 5.2), 3.2, 0.36, C, j + (s > 0 ? 1 : 0));
  });
  k.box(Math.min(door[0], pond[0]) + 1.7, pond[0] - POND_R, pond[1] - 0.8, pond[1] + 0.8, 0, 0.06, C.paver);
  const seg = k.lod > 1 ? 28 : k.lod ? 18 : 10;
  k.prism(circle(pond, POND_R + 0.35, seg), 0, 0.4, C.kerb, [circle(pond, POND_R, seg)]);
  k.cyl(pond[0], pond[1], 0, 0.28, POND_R, POND_R, C.water, seg);
  if (k.lod > 1) for (const [a, r] of [[0.4, 1.9], [1.7, 2.4], [2.9, 1.2], [4.1, 2.5], [5.2, 1.6], [0, 0.3]]) k.cyl(pond[0] + r * Math.cos(a), pond[1] + r * Math.sin(a), 0.28, 0.31, 0.42, 0.42, C.lily, 7);

  solar(k, [[26, 208], [38, 208], [38, 250], [26, 250]].map(toLocal), [], PLINTH + top, C.solar);
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[...door, 9], [door[0] + 8, door[1], 9], [...pond, 9]], C, { seed: 241 });
}

export default { basis: 'pictures', id: 'w37947999', name: 'Department of Electrical Communication Engineering', origin: [24.8, 235.4], deg: 0, build };
