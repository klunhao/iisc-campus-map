// Computer Science and Automation (CSA, OSM r8727294), west of Electrical Engineering.
// Plan and roofs, from the aerial (looked at, not traced): it matches the OSM outline along the
// north wing: a grey pitched sheet roof over its middle (about 38 m), a flat terracotta roof on
// its east third and on the small corner block at the west end. Of the west wing only a narrow
// tan strip shows between the trees; the outline is kept there. The wing along the south of the
// court (terracotta roof, solar panels) is drawn with Electrical Engineering (see ee.js).
//
// Seen in the department's own pictures (csa.iisc.ac.in, looked at, not kept):
//  - Its floor plans ("CSA Map": ground, first and second floor, 2019) show an L of two wings
//    round the "CSA Lawn" with Electrical Engineering on the lawn's other two sides, the stair,
//    lift and "Welcome to CSA" desk in the corner block where the wings meet, and the way in on
//    the outer (west) side just south of that block. Second-floor rooms run along both wings:
//    three storeys, as OSM's levels say.
//  - A header picture of the entrance ("images/random/01.jpg", undated, older than the plans):
//    a white-painted stair tower with CSA in red block letters high on its face, a tall strip
//    of grey louvres beside the letters and narrow slit windows on its other face; next to it
//    a flat white porch on square columns that a drive passes under, its deep fascia carrying
//    the department's name in red letters; behind the porch the wing's upper floor with its
//    windows in one long band inside a deep white box frame. Plaster walls, white to pale grey.
// From the plans the tower is the north-west corner block and the porch stands in the nook
// south of it, facing west onto the service road; the picture agrees (tower left of the porch).
//
// Still assumed: the porch's size (it fills the nook of the outline, about 9 m by 6 m); the
// boxed window bands repeated along the whole west face and on the second floor (one bay on
// one floor is seen); the windows of every other face (plain bays with sunshades); how far the
// tower stands above the roof. The fascia's name is drawn as a red block per letter, not spelled
// (the kit's sign font lacks a U). A red granite arch sign with the department's name (header picture
// "02.jpg") stands by a road, but where is not known: left out.
// Not in the map yet: models.html?m=csa.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, windows, offsetRing } from './parts.js';

const V = { id: 'r8727294', origin: [515.9, -627.5] };
const SHEET = { at: [519, -614.8], deg: 4, len: 38, w: 11.5 };          // the grey sheet roof
const FL = 3.5, FLOORS = 3, PLINTH = 0.3;
// the corner block: its south-west corner (campus metres); its west face runs north from there
const TOWER = { at: [484.05, -623.24], deg: 94.2, len: 11, deep: 7.85, up: 1.5 };
const PORCH = { from: -9.6, to: -0.3, out: 6, h: 3.3, fascia: 0.85 };  // along the west wing's face, south of the tower
const WEST_FACE = 5, TOWER_EDGES = [3, 4];                              // edges of the OSM outline

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, wall: C0.csaWall || '#e4e2dc', red: C0.csaLetters || '#c8372d' };
  const fp = b.footprint.map(toLocal);
  const o = { fl: FL, floors: FLOORS, wall: C.wall, parapet: C.wall, trim: C.trim, roof: C.tile, glass: C.glass, frame: C.frame, pitch: 3.3 };
  const top = PLINTH + FL * FLOORS, T = top + 0.8 + TOWER.up;
  k.prism(offsetRing(fp, 0.4), 0, PLINTH, C.granite);
  k.lift(PLINTH, () => {
    shell(k, fp, [], o);
    const osm = fp.length === 8;                                         // the edge numbers hold only for the outline seen
    windows(k, fp, { ...o, skip: (i) => osm && (i === WEST_FACE || TOWER_EDGES.includes(i)) });
  });
  const [su, sv] = toLocal(SHEET.at);
  k.frame(su, sv, SHEET.deg, () => k.roof(-SHEET.len / 2, SHEET.len / 2, -SHEET.w / 2, SHEET.w / 2, top + 0.8, top + 2.6, 'u', C.shutter, { gable: C.wall, over: 0.4 }));

  // ---- tower, porch and the west face, in one frame: u north along the west face, v west (out) ----
  const [tu, tv] = toLocal(TOWER.at), wf = -TOWER.deep;                  // wf: the west wing's face
  k.frame(tu, tv, TOWER.deg, () => {
    const L = TOWER.len;
    k.box(-0.15, L + 0.6, wf, 0.15, 0, T, C.wall);
    k.box(-0.25, L + 0.7, wf - 0.1, 0.25, T, T + 0.2, C.trim);
    if (k.lod) {
      k.box(6.3, 7.5, 0.15, 0.2, PLINTH + FL + 1, T - 1.5, C.shutter);                     // the louvre strip
      for (let f = 0; f < FLOORS; f++) k.box(L + 0.6, L + 0.66, wf + 3.2, wf + 3.9, PLINTH + f * FL + 0.8, PLINTH + f * FL + 2.9, C.glass);   // slit windows, north face
    }
    if (k.lod > 1) k.text('CSA', 3.2, T - 3.0, 1.0, 0.15, 0.06, C.red);
    else if (k.lod) k.box(1.7, 4.7, 0.15, 0.19, T - 3.0, T - 2.0, C.red);

    // the porch: a flat slab with a deep fascia on two square columns, the drive under it
    const P = PORCH, pv = wf + P.out;
    k.box(P.from - 1.5, P.to, wf, pv + 3, 0, 0.05, C.paver);
    k.box(P.from, P.to, wf, pv, P.h, P.h + P.fascia, C.trim);
    for (const u of [P.from + 0.1, P.to - 0.6]) k.box(u, u + 0.5, pv - 0.6, pv - 0.1, 0, P.h, C.trim);
    k.box((P.from + P.to) / 2 - 1.6, (P.from + P.to) / 2 + 1.6, wf - 0.04, wf + 0.06, PLINTH, 2.8, C.glass);   // the way in
    // the name on the fascia: a red block per letter (the kit's sign font has no U)
    const name = 'COMPUTER SCIENCE & AUTOMATION', cell = (P.to - P.from - 1.0) / name.length;
    if (k.lod > 1) [...name].forEach((ch, i) => { if (ch !== ' ') k.box(P.to - 0.5 - (i + 0.82) * cell, P.to - 0.5 - (i + 0.18) * cell, pv, pv + 0.04, P.h + 0.28, P.h + 0.58, C.red); });
    else if (k.lod) k.box(P.from + 0.5, P.to - 0.5, pv, pv + 0.03, P.h + 0.28, P.h + 0.58, C.red);

    // the west face south of the porch: each upper floor's windows in one band inside a deep box frame
    const a = P.from - 1.0, z = -49.6, n = Math.max(1, Math.round((a - z) / 6.4)), bay = (a - z) / n;
    for (let j = 0; j < n; j++) {
      const c = a - (j + 0.5) * bay, hw = bay / 2 - 0.8;
      k.box(c - hw + 0.3, c + hw - 0.3, wf - 0.02, wf + 0.05, PLINTH + 1.0, PLINTH + 2.35, C.glass);           // ground floor
      for (let f = 1; f < FLOORS; f++) {
        const h = PLINTH + f * FL;
        k.box(c - hw, c + hw, wf - 0.02, wf + 0.05, h + 0.95, h + 2.35, C.glass);
        if (!k.lod) continue;
        k.box(c - hw - 0.3, c + hw + 0.3, wf, wf + 0.7, h + 2.35, h + 2.5, C.trim);
        k.box(c - hw - 0.3, c + hw + 0.3, wf, wf + 0.7, h + 0.8, h + 0.95, C.trim);
        for (const u of [c - hw - 0.3, c + hw + 0.15]) k.box(u, u + 0.15, wf, wf + 0.7, h + 0.95, h + 2.35, C.trim);
        if (k.lod > 1) for (let m = 1; m < 4; m++) k.box(c - hw + 2 * hw * m / 4 - 0.03, c - hw + 2 * hw * m / 4 + 0.03, wf + 0.05, wf + 0.08, h + 0.95, h + 2.35, C.frame);
      }
    }
  });
}

export default { basis: 'pictures', id: V.id, name: 'Computer Science and Automation', origin: V.origin, deg: 0, build };
