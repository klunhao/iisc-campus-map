// Centre for Neuroscience (OSM w37948000), west of Janata Bazaar; its address is the "Old TIFR
// Building, Gulmohar Marg" (cns.iisc.ac.in contact page). Evidence in ref/models.md.
//
// Plan and roofs, from the aerial (looked at, not traced, good to about 3 m): the OSM outline is
// a loose box; the plan here is redrawn: white-roofed blocks on the west and east joined along
// the north and south round a court of trees, a strip of grey roof with small roof lights along
// the north, an older wing with terracotta roofs at the north-west, and a square tiled roof
// standing out of the east face over a lawn.
//
// Faces, from two pictures on the centre's own site (looked at, not kept):
// - cns.iisc.ac.in/about/overview, banner picture "cns-overview2.jpg" (uploaded 2019): the
//   entrance. Two storeys of white plaster; windows in groups of three or four panes with a pale
//   grey panel under the ground-floor ones and a thin continuous sunshade over each row. The
//   entrance is a drive-through porch on round columns with arched beams; its roof is a terrace
//   at first-floor level with a steel railing, under an open Mangalore-tile gable roof on a light
//   steel frame with trusses. A ramp with steel rails runs along the wall under the porch. A
//   wall clad in buff stone with a ribbon of windows stands beyond the porch. Lawn and low
//   hedges in front. The tiled porch roof is the square tiled roof on the aerial, which puts the
//   entrance on the east face; which end the stone wall is at (north here) is inferred from
//   the camera angle.
// - the same page, picture "DSC_0599" (2019): the court: a big tree ringed by long benches of
//   red granite on grey bases, grey paving, white walls and a low white-framed veranda.
//
// Still assumed: two storeys on the west blocks too (only the east block's face was seen), the
// faces away from the entrance, the side of the court the veranda is on, and all of the old
// north-west wing (cream, two storeys). No name board was seen, so none is drawn.
// Not in the map yet: models.html?m=neuro.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, shell, stone, tree, wood, offsetRing } from './parts.js';

const N = { id: 'w37948000', origin: [41, 334] };
const FRAME = [-8, 296, 92, 376];
const MAIN = [[20, 327], [48, 327], [48, 312], [70, 312], [70, 345], [46, 345], [46, 353], [24, 353], [24, 345], [20, 345]];
const COURT = [[50, 324], [60, 324], [60, 343], [50, 343]];
const OLD = [[7, 349], [24, 349], [24, 361], [7, 361]];
const PORCH = [[70, 330], [78, 330], [78, 338.5], [70, 338.5]];      // the tiled roof on the aerial
const PL = 0.3, FL = 3.6, FLOORS = 2, TOP = PL + FL * FLOORS;

// Grouped windows under one long sunshade per floor, along every long enough edge.
function ribbons(k, ring, o, { hole = false } = {}) {
  k.edges(ring, (len) => {
    if (len < 5) return;
    const n = Math.max(1, Math.round(len / o.pitch)), p = len / n, w = Math.min(o.w, p - 1.0);
    for (let f = 0; f < o.floors; f++) {
      const h = f * o.fl, s = h + 1.0, t = s + 1.4;
      if (!k.lod) { k.box(p * 0.2, len - p * 0.2, -0.02, 0.04, s, t, o.glass); continue; }
      for (let j = 0; j < n; j++) {
        const c = (j + 0.5) * p;
        k.box(c - w / 2, c + w / 2, -0.02, 0.05, s, t, o.glass);
        if (k.lod > 1) {
          for (const d of [-w / 6, w / 6]) k.box(c + d - 0.03, c + d + 0.03, 0.05, 0.08, s, t, o.trim);
          if (f === 0) k.box(c - w / 2, c + w / 2, -0.02, 0.04, h + 0.2, s - 0.08, o.spandrel);
        }
      }
      k.box(0.3, len - 0.3, 0, 0.55, t + 0.1, t + 0.2, o.trim);
    }
  }, { hole });
}

function build(k, C0, b, toLocal) {
  const C = { ...hostelColours(C0), spandrel: C0.neuroSpandrel || '#c6c9c8', stoneWall: C0.neuroStone || '#cdb88c', bench: C0.neuroBench || '#a94a3d', wood: C0.neuroWood || '#8a6a4c' };
  const fine = k.lod > 1, L = (r) => r.map(toLocal);
  const fp = L(MAIN), court = L(COURT), pr = L(PORCH);
  stone(k, C.stoneWall);

  // ---- the main blocks: two storeys of white plaster, white flat roofs ----
  const o = { fl: FL, floors: FLOORS, wall: C.white, trim: C.trim, roof: C.whiteRoof, glass: C.glass, spandrel: C.spandrel, pitch: 4.2, w: 2.6 };
  k.prism(offsetRing(fp, 0.4), 0, PL, C.concrete, [court]);
  k.lift(PL, () => {
    shell(k, fp, [court], o);
    ribbons(k, fp, o);
    ribbons(k, court, o, { hole: true });
  });
  // the grey strip of roof along the north with its roof lights
  {
    const [u0, v0] = toLocal([24.6, 345.6]), [u1, v1] = toLocal([45.4, 352.4]);
    k.box(u0, u1, v0, v1, TOP + 0.22, TOP + 0.26, C.concrete);
    if (k.lod) for (let i = 0; i < 6; i++) { const u = u0 + 2 + i * (u1 - u0 - 4) / 5; k.box(u - 0.6, u + 0.6, v0 + 0.6, v0 + 1.8, TOP + 0.26, TOP + 0.6, C.trim); if (fine) k.box(u - 0.4, u + 0.4, v0 + 0.8, v0 + 1.6, TOP + 0.6, TOP + 0.63, C.glass); }
  }
  // the wall clad in buff stone beyond the porch, with its ribbon of windows (end inferred)
  {
    const [u, v0] = toLocal([70, 339.3]), [, v1] = toLocal([70, 345]);
    k.box(u, u + 0.3, v0, v1 + 0.15, PL, TOP + 0.8, C.stoneWall);
    for (let f = 0; f < FLOORS; f++) k.box(u + 0.3, u + 0.34, v0 + 0.6, v1 - 0.5, PL + f * FL + 1.2, PL + f * FL + 2.3, C.glass);
  }

  // ---- the entrance porch on the east face: a drive-through on round columns and arched
  // beams, a railed terrace on top, an open tiled gable roof on a steel frame ----
  const T1 = PL + FL, EAVE = 7.2, RIDGE = 9.1;
  {
    const [u0, v0] = pr[0], [u1, v1] = pr[2], vm = (v0 + v1) / 2;
    k.box(u0 + 2.2, u1 - 0.6, v0 - 9, v1 + 8, 0, 0.03, C.paver);                       // the drive passing under
    k.box(u0, u1, v0, v1, T1 - 0.35, T1, C.white);                                    // terrace slab
    k.edges(pr, (len, i) => {
      if (i === 3) return;                                                           // the side on the building
      const nb = 2, bay = len / nb, aw = bay - 0.8, hs = T1 - 0.75 - aw / 2;
      if (k.lod) k.wall(0, len, PL - 0.3, T1 - 0.35, 0.4, C.white, Array.from({ length: nb }, (_, j) => ({ u: (j + 0.5) * bay, w: aw, h0: 0.03, hs })));
      else { k.box(0, len, -0.4, 0, T1 - 0.9, T1 - 0.35, C.white); for (let j = 0; j <= nb; j++) k.box(j * bay - 0.3, j * bay + 0.3, -0.4, 0, 0, T1 - 0.9, C.white); }
      if (k.lod) for (let j = 0; j <= nb; j++) k.cyl(Math.min(len - 0.2, Math.max(0.2, j * bay)), -0.2, 0, hs, 0.34, 0.34, C.white, fine ? 12 : 8);
      if (k.lod) {                                                                   // steel railing round the terrace
        for (const h of [0.55, 1.0]) k.box(0, len, -0.1, -0.04, T1 + h, T1 + h + 0.05, C.rail);
        if (fine) for (let u = 0.5; u < len; u += 1.0) k.box(u - 0.025, u + 0.025, -0.1, -0.04, T1, T1 + 1.0, C.rail);
      }
      for (let j = 0; j <= nb; j++) { const u = Math.min(len - 0.1, Math.max(0.1, j * bay)); k.box(u - 0.07, u + 0.07, -0.17, -0.03, T1, EAVE + 0.1, C.trim); }   // roof posts
    });
    // the roof: ridge east-west, tiles on top, timber colour below, open gable with a truss
    const a0 = u0 - 0.2, a1 = u1 + 0.8, b0 = v0 - 0.8, b1 = v1 + 0.8, e = EAVE - 0.2;
    for (const [b, s] of [[b0, 1], [b1, -1]]) {
      k.poly([[a0, b, e], [a1, b, e], [a1, vm, RIDGE], [a0, vm, RIDGE]], C.tile, [(a0 + a1) / 2, vm, e]);
      k.poly([[a0, b + s * 0.1, e - 0.08], [a1, b + s * 0.1, e - 0.08], [a1, vm, RIDGE - 0.12], [a0, vm, RIDGE - 0.12]], C.wood, [(a0 + a1) / 2, vm, RIDGE + 3]);
    }
    if (k.lod) for (const a of fine ? [u1 + 0.3, (u0 + u1) / 2] : [u1 + 0.3]) k.frame(a, v0, 90, () => {
      const len = v1 - v0;
      k.rake(-0.7, len + 0.7, -0.06, 0.06, e - 0.1, RIDGE - 0.25, 0.13, C.trim);
      k.box(-0.1, len + 0.1, -0.05, 0.05, EAVE, EAVE + 0.12, C.trim);
      k.box(len / 2 - 0.05, len / 2 + 0.05, -0.05, 0.05, EAVE, RIDGE - 0.2, C.trim);
    });
    // the door, and the ramp with steel rails along the wall under the porch
    k.box(u0 - 0.02, u0 + 0.06, vm - 1.2, vm + 1.2, PL, PL + 2.5, C.darkGlass);
    k.box(u0, u0 + 1.7, v0 + 2.2, v1 - 0.6, 0, PL, C.concrete);
    k.poly([[u0, v0 - 1.6, 0.02], [u0 + 1.7, v0 - 1.6, 0.02], [u0 + 1.7, v0 + 2.2, PL], [u0, v0 + 2.2, PL]], C.concrete, [u0 + 0.8, v0, -2]);
    if (k.lod) for (const h of [0.6, 1.0]) k.box(u0 + 1.64, u0 + 1.7, v0 + 2.2, vm - 1.3, PL + h, PL + h + 0.05, C.rail);
  }
  // the lawn and a low hedge in front of the entrance
  {
    const [u0, v0] = toLocal([79.2, 320]), [u1, v1] = toLocal([92, 349]);
    k.box(u0, u1, v0, v1, 0, 0.03, C.lawn);
    if (k.lod) k.box(u0, u0 + 0.9, v0 + 2, v1 - 2, 0.03, 0.7, C.leaf2);
  }

  // ---- the court: a big tree ringed by red granite benches; a low white veranda (side assumed) ----
  k.flat(court, 0.05, C.paver);
  {
    const [u, v] = toLocal([55, 333]);
    tree(k, u, v, 0.8, C, 1);
    if (k.lod) for (const [du, dv, lu, lv] of [[0, -3.2, 2.6, 0.45], [0, 3.2, 2.6, 0.45], [-3.2, 0, 0.45, 2.6], [3.2, 0, 0.45, 2.6]]) {
      k.box(u + du - lu + 0.1, u + du + lu - 0.1, v + dv - lv + 0.08, v + dv + lv - 0.08, 0.05, 0.42, C.granite);
      k.box(u + du - lu, u + du + lu, v + dv - lv, v + dv + lv, 0.42, 0.52, C.bench);
    }
    const [c0, w0] = toLocal([50, 325]), [, w1] = toLocal([50, 342]);
    k.box(c0, c0 + 2.2, w0, w1, 3.0, 3.18, C.trim);
    if (k.lod) for (let y = w0 + 0.2; y <= w1; y += (w1 - w0 - 0.4) / 4) k.box(c0 + 1.95, c0 + 2.15, y - 0.1, y + 0.1, 0.05, 3.0, C.trim);
  }

  // ---- the older wing at the north-west (all assumed but its terracotta roof) ----
  plainHostel(k, C0, b, toLocal, { ring: OLD, floors: 2, wall: 'cream', roof: 'tile' });

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp, L(OLD)], [[...toLocal([82, 334]), 15]], C, { seed: 191 });
}

export default { basis: 'pictures', id: N.id, name: 'Centre for Neuroscience', origin: N.origin, deg: 0, build };
