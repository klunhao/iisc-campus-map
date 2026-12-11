// Main Guest House (OSM r16170559). Evidence in ref/models.md.
// Seen on IISc's own pictures (looked at, not kept): "Main Guest House, IISc"
// (iisc.ac.in/main-guest-house-iisc, photo dated 2018) and the thumbnail on
// iisc.ac.in/about/guests-corner. They show the entrance: one storey of brick-red walls with
// horizontal courses, under a deep pale-grey flat concrete roof slab that overhangs the walls;
// a lower flat canopy slab over the door carrying a long white name board with blue letters
// and a blue border, on a pale pier; a few steps, a ramp with steel railings beside it, a row
// of potted plants along the wall, casement windows with white frames, lawn beside the drive.
// The aerial (looked at, not traced) matches the OSM outline and its lawn court: flat concrete
// roofs, a red-tiled flat roof at the south-west, and a small hipped terracotta roof on the east
// side of the south block.
// Changed from the first model: one storey, not two (the picture shows one at the entrance;
// the short shadows on the aerial say the same for the other wings, which is a judgement), and
// the hipped tile roof now sits on the building instead of being drawn as the porch.
// Still assumed: that the entrance is the east end of the south face, where the drive from
// Tala Marg arrives (no picture fixes the side; it fits the lawn and ramp seen beside it);
// the windows' rhythm on every other face; the wings' walls being the same red as the entrance.
// The name board is drawn plain (the sign font lacks U and H).
// Not in the map yet: models.html?m=mgh.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, windows, wood, offsetRing } from './parts.js';
import { PAT } from '../../../src/world3d/landmarks/kit.js';

const G = { id: 'r16170559', origin: [304, 86] };
const FRAME = [250, 40, 356, 132];
const HIP = [308.5, 66.5, 316.5, 77.5];            // x0 y0 x1 y1: the hipped tile roof on the aerial
const TERRACE = [281, 61, 298, 67.5];              // the red-tiled flat roof
const SOUTH = [[309.2, 55.6], [273.4, 57.1]];      // the south face, from its east corner (OSM)
const FL = 3.5, PL = 0.3, SLAB = 0.5;

function build(k, C0, b, toLocal) {
  const C = { ...hostelColours(C0), brick: C0.mghBrick || '#b5473b', slab: C0.mghSlab || '#dcdbd6', blue: C0.mghBlue || '#2c4f9e', steel: C0.mghSteel || '#b9bcc0', pot: C0.mghPot || '#9a5a3c' };
  k.pattern(C.brick, PAT.brick);
  const fp = b.footprint.map(toLocal), holes = (b.holes || []).map((h) => h.map(toLocal));
  const top = PL + FL;
  k.prism(offsetRing(fp, 0.4), 0, PL, C.concrete, holes);
  k.lift(PL, () => {
    k.prism(fp, 0, FL, C.brick, holes);
    const o = { fl: FL, floors: 1, glass: C.glass, trim: C.trim, frame: C.trim, pitch: 3.6, w: 1.6, hh: 1.3, sill: 1.0, shade: false };
    windows(k, fp, o);
    for (const h of holes) windows(k, h, o, { hole: true });
  });
  // the deep roof slab, out over the walls
  k.prism(offsetRing(fp, 0.9), top, top + SLAB, C.slab, holes.map((h) => offsetRing(h, -0.6)));
  k.flat(offsetRing(fp, -0.4), top + SLAB + 0.02, C.concrete, holes.map((h) => offsetRing(h, 0.4)));
  // the hipped tile roof and the red-tiled flat roof, on top
  const [a0, b0] = toLocal([HIP[0], HIP[1]]), [a1, b1] = toLocal([HIP[2], HIP[3]]);
  k.box(a0, a1, b0, b1, top, top + SLAB + 0.25, C.slab);
  k.roof(a0, a1, b0, b1, top + SLAB + 0.25, top + SLAB + 2.1, 'v', C.tile, { hipA: 2.5, hipB: 2.5, over: 0.5 });
  const [t0, s0] = toLocal([TERRACE[0], TERRACE[1]]), [t1, s1] = toLocal([TERRACE[2], TERRACE[3]]);
  k.box(t0, t1, s0, s1, top + SLAB + 0.02, top + SLAB + 0.06, C.tile);
  for (const h of holes) k.flat(h, 0.06, C.lawn);

  // the entrance, at the east end of the south face: u runs west along the wall from the
  // corner, v out of the building
  const p = toLocal(SOUTH[0]), q = toLocal(SOUTH[1]);
  k.frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, () => {
    const D = 3.6, CH = 2.85;                                               // door centre; canopy underside
    k.box(-6, 9, 0.45, 5.5, 0, 0.04, C.paver);                               // the drive's apron
    k.box(D - 1.6, D + 1.6, 0, 1.5, 0, PL, C.concrete);                      // landing and two steps
    for (let s = 0; s < 2; s++) k.box(D - 1.6, D + 1.6, 1.5 + s * 0.32, 1.82 + s * 0.32, 0, PL - (s + 1) * 0.1, C.concrete);
    k.box(D - 0.8, D + 0.8, -0.05, 0.06, PL, PL + 2.3, C.darkGlass);         // the doorway, in shade
    if (k.lod) k.box(D - 0.8, D - 0.05, 0.06, 0.1, PL, PL + 2.2, C.door);   // one leaf open
    k.box(-4.6, D + 3.2, -0.4, 3.3, CH, CH + 0.4, C.slab);                   // the canopy slab, out past the corner
    k.box(-0.5, 0.2, 1.7, 2.5, 0, CH, C.slab);                               // its pier
    k.box(-4.3, D + 0.4, 3.3, 3.38, CH - 0.06, CH + 0.5, C.signText);        // the name board
    if (k.lod) {
      k.box(-3.7, D - 0.2, 3.38, 3.4, CH + 0.12, CH + 0.32, C.blue);
      for (const [h0, h1] of [[CH - 0.06, CH - 0.01], [CH + 0.45, CH + 0.5]]) k.box(-4.3, D + 0.4, 3.38, 3.4, h0, h1, C.blue);
      // the ramp east of the steps, steel railings both sides
      k.box(-7.5, D - 1.6, 0.5, 1.7, 0, PL * 0.6, C.concrete);
      for (const v of [0.5, 1.7]) {
        for (const h of [0.55, 0.95]) k.box(-7.5, D - 1.7, v - 0.03, v + 0.03, h, h + 0.05, C.steel);
        if (k.lod > 1) for (let u = -7.5; u <= D - 1.7; u += 1.5) k.box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, 0.1, 0.95, C.steel);
      }
    }
    if (k.lod > 1) for (let u = D + 2.2; u < 16; u += 0.9) { k.cyl(u, 0.75, 0, 0.3, 0.16, 0.2, C.pot, 6); k.sphere(u, 0.75, 0.6, 0.36, C.leaf2, 6, 4); }   // potted plants
    k.box(-12, -5, -9, -1, 0, 0.03, C.lawn);                                 // the lawn beside the drive
  });

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[...toLocal([308, 52]), 13]], C, { seed: 151, step: 13, gap: 5 });
}

export default { basis: 'pictures', id: G.id, name: 'Main Guest House', origin: G.origin, deg: 0, build };
