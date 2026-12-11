// Division of Biological Sciences (OSM w398078191), the largest building in the north-west.
// Evidence in ref/models.md.
//
// Seen in a walk-through video (YouTube BwuDJ2lnhnM, "IISc biological science | IISc
// biotechnology | IISc biochemistry | IISc biology", 2021; looked at, not kept):
// - walls of ivory plaster outside, pale yellow round the inner courts;
// - the main entrance: a tall pergola of concrete beams on square columns, about three storeys
//   high, along the front; under it broad steps, timber-and-glass doors, a maroon name board
//   "Biological Sciences", and big dark-framed grids of glass beside and above the doors;
// - windows elsewhere: wide dark-framed grids of panes, no sunshades;
// - an inner court with a tree, a broad flight of steps up to the first floor, the departments'
//   boards over it (Biochemistry and Microbiology and Cell Biology in blue, Centre for Ecological
//   Sciences in green, one per floor), and a curved bay clad in grey with ribbons of tinted glass;
// - the courts' faces: open corridors behind solid parapets, with bands of grey louvres;
// - four levels counted at the court stair (ground, two named floors, one more above).
// The aerial (looked at, not traced) matches the OSM outline loosely (to about 5 m): a cluster of
// joined blocks with flat tan roofs, solar panels on most, a white-roofed part at the north, and
// square light wells, five of which are cut here. It also shows the pergola, as white slats on
// the east face of the north-east block (which is how the entrance side is known), the round
// roof of the curved bay, and the tree court beside it, cut here as a sixth court.
// Still assumed: the storey height, the window rhythm on the faces the video does not show (most
// of them), where exactly the court stair and its boards stand, the size of the tree court.
// Not in the map yet: models.html?m=biosci.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, stone, wood, tree, offsetRing } from './parts.js';

const FRAME = [-292, 218, -118, 400];
const FLOORS = 4, FL = 3.6, PL = 0.3;
const sq = ([x, y, r]) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
const WELLS = [[-218, 322, 5], [-250, 298, 4], [-213, 257, 4], [-162, 300, 3.5], [-150, 287, 3.5]].map(sq);
const COURT = [[-195, 313], [-184.5, 313], [-184.5, 350], [-197, 350], [-197, 333], [-195, 333]];   // the tree court (aerial, to about 3 m)
const DRUM = [-203, 322.5, 10];                    // the curved grey bay: centre and radius (aerial)
const ENTRANCE = [[-161.1, 364.6], [-168.6, 312.2]];   // the east face of the north-east block, north end first
const PERGOLA = { u0: 0.5, u1: 20, depth: 7, h: 10.6 };   // along that face from its north end (aerial: about 20 m by 7 m)
const PANELS = [[-246, 302, -222, 318], [-232, 262, -206, 282], [-178, 296, -168, 312], [-146, 292, -138, 310], [-178, 272, -150, 282]];
const WHITE = [-228, 356, -206, 372];

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, ivory: C0.bioWall || '#ece7d3', yellow: C0.bioCourt || '#ead99a', grey: C0.bioGrey || '#8b8d8f', louvre: C0.bioLouvre || '#a3a7ab',
    line: C0.bioLine || '#2e3236', maroon: C0.bioBoard || '#8e3a34', timber: C0.bioTimber || '#8a5a3c', tint: C0.bioTint || '#3d3a4a',
    blue: C0.bioBlue || '#2b4fa3', green: C0.bioGreen || '#1f7a5c', step: C0.bioStep || '#9a9792' };
  stone(k, C.granite);
  const fine = k.lod > 1;
  const fp = b.footprint.map(toLocal), wells = WELLS.map((r) => r.map(toLocal)), court = COURT.map(toLocal), holes = [...wells, court];
  const top = PL + FL * FLOORS;
  // a flat panel on the wall plane of the current edge frame, d metres proud of it
  const q = (u0, u1, h0, h1, d, col) => k.poly([[u0, d, h0], [u1, d, h0], [u1, d, h1], [u0, d, h1]], col, [(u0 + u1) / 2, d - 1, (h0 + h1) / 2]);
  // a grid of panes: glass with dark frame lines
  const grid = (u0, u1, h0, h1, nu, nh, glass = C.glass) => {
    q(u0, u1, h0, h1, 0.03, glass);
    if (!fine) return;
    for (let i = 0; i <= nu; i++) { const u = u0 + (u1 - u0) * i / nu; q(u - 0.04, u + 0.04, h0, h1, 0.05, C.line); }
    for (let j = 0; j <= nh; j++) { const h = h0 + (h1 - h0) * j / nh; q(u0, u1, h - 0.04, h + 0.04, 0.05, C.line); }
  };

  k.prism(offsetRing(fp, 0.4), 0, PL, C.granite, holes);
  k.lift(PL, () => shell(k, fp, holes, { fl: FL, floors: FLOORS, wall: C.ivory, trim: C.trim, roof: C.flatRoof, parapet: C.trim }));

  // ---- outer faces: wide dark-framed grids of panes, one per bay -------------------------------
  const [ea, eb] = ENTRANCE.map(toLocal);
  const isEntrance = (i) => { const p = fp[i], r = fp[(i + 1) % fp.length]; return [p, r].every((c) => Math.hypot(c[0] - ea[0], c[1] - ea[1]) < 1 || Math.hypot(c[0] - eb[0], c[1] - eb[1]) < 1); };
  k.edges(fp, (len, i) => {
    if (len < 4) return;
    const front = isEntrance(i), n = Math.max(1, Math.round(len / 6.5)), p = len / n;
    for (let f = 0; f < FLOORS; f++) {
      const h = PL + f * FL + 1.0;
      if (!k.lod) { if (!(front && f < 3)) q(p * 0.2, len - p * 0.2, h, h + 1.5, 0.03, C.glass); else q(PERGOLA.u1 + 1.5, len - 1.5, h, h + 1.5, 0.03, C.glass); continue; }
      for (let j = 0; j < n; j++) {
        const c = (j + 0.5) * p, w = Math.min(4.4, p - 1.2);
        if (front && f < 3 && c - w / 2 < PERGOLA.u1 + 0.5) continue;        // the entrance front has its own glass
        grid(c - w / 2, c + w / 2, h, h + 1.5, 4, 2);
      }
    }
  });

  // ---- the courts: pale yellow, open corridors behind parapets, grey louvre bands ----------------
  for (const h of holes) k.edges(h, (len) => {
    q(0, len, PL, top, 0.02, C.yellow);
    for (let f = 0; f < FLOORS; f++) {
      const h0 = PL + f * FL;
      q(0.4, len - 0.4, h0 + (f ? 1.05 : 0.1), h0 + 2.5, 0.04, C.darkGlass);            // the corridor, in shade
      if (!k.lod) continue;
      q(0.4, len - 0.4, h0 + 2.5, h0 + 3.2, 0.05, C.louvre);
      if (fine) for (let s = 0; s < 3; s++) q(0.4, len - 0.4, h0 + 2.62 + s * 0.2, h0 + 2.68 + s * 0.2, 0.06, C.frame);
      for (let u = 0, n = Math.max(1, Math.round(len / 5)); u <= n; u++) { const c = Math.min(len - 0.25, Math.max(0.25, len * u / n)); q(c - 0.25, c + 0.25, h0, h0 + FL, 0.07, C.yellow); }
    }
  }, { hole: true });
  for (const h of wells) k.flat(h, 0.05, C.pave);
  k.flat(court, 0.05, C.paver);

  // ---- the curved grey bay on the tree court, ribbons of tinted glass --------------------------
  {
    const [u, v] = toLocal([DRUM[0], DRUM[1]]), r = DRUM[2], seg = fine ? 28 : k.lod ? 18 : 10;
    k.cyl(u, v, PL, top + 0.9, r, r, C.grey, seg);
    for (let f = 1; f < FLOORS; f++) k.cyl(u, v, PL + f * FL + 1.0, PL + f * FL + 2.4, r + 0.05, r + 0.05, f === FLOORS - 1 ? C.tint : C.glass, seg);
  }
  // ---- the court stair and the departments' boards over it (place assumed) ---------------------
  {
    const [u0, v0] = toLocal([-196, 337]), [u1, v1] = toLocal([-187, 349.9]), n = k.lod ? 9 : 3, run = (v1 - 1 - v0) / n;
    for (let i = 0; i < n; i++) k.box(u0, u1, v0 + i * run, v1, 0, PL + FL * (i + 1) / n, C.step);
    if (k.lod) {
      for (const s of [u0, u1]) k.box(s - 0.12, s + 0.12, v0, v1, 0, PL + FL + 0.9, C.yellow);     // the solid side walls
      const mid = (u0 + u1) / 2;
      k.frame(mid, v1 - 0.02, 180, () => { for (const [f, col] of [[1, C.blue], [2, C.green]]) { k.box(-2.2, 2.2, 0, 0.1, PL + f * FL + 2.5, PL + f * FL + 3.15, col); if (fine) q(-1.7, 1.7, PL + f * FL + 2.75, PL + f * FL + 2.9, 0.11, C.signText); } });
      const [tu, tv] = toLocal([-189.5, 323]);
      tree(k, tu, tv, 0.75, C, 1);
    }
  }

  // ---- the entrance: the tall pergola, steps, doors, name board, grids of glass ----------------
  k.frame(ea[0], ea[1], Math.atan2(eb[1] - ea[1], eb[0] - ea[0]) * 180 / Math.PI, () => {
    const { u0, u1, depth: D, h: PH } = PERGOLA, mid = (u0 + u1) / 2;
    for (let i = 0; i < 5; i++) { const u = u0 + 0.4 + (u1 - u0 - 0.8) * i / 4; k.box(u - 0.38, u + 0.38, D - 0.76, D, 0, PH, C.ivory); }   // the columns
    k.box(u0, u1, D - 0.76, D, PH, PH + 0.7, C.ivory);                                  // the beam over them
    for (const u of [u0, u1 - 0.45]) k.box(u, u + 0.45, 0, D, PH, PH + 0.7, C.ivory);
    if (k.lod) for (let i = 1, n = fine ? 12 : 6; i < n; i++) { const u = u0 + (u1 - u0) * i / n; k.box(u - 0.15, u + 0.15, 0, D - 0.76, PH + 0.15, PH + 0.7, C.trim); }   // the slats
    for (let s = 0; s < 3; s++) k.box(mid - 5.5, mid + 5.5, 0, 1.4 + (2 - s) * 0.4, 0, PL * (s + 1) / 3, C.step);   // steps
    // doors: timber frames, glass
    k.box(mid - 1.7, mid + 1.7, -0.05, 0.1, PL, PL + 2.9, C.timber);
    if (k.lod) { q(mid - 1.5, mid - 0.15, PL + 1.0, PL + 2.2, 0.11, C.glass); q(mid + 0.15, mid + 1.5, PL + 1.0, PL + 2.2, 0.11, C.glass); q(mid - 1.5, mid + 1.5, PL + 2.35, PL + 2.8, 0.11, C.glass); }
    // the name board
    k.box(mid - 3.5, mid + 3.5, 0, 0.14, PL + 3.1, PL + 4.1, C.maroon);
    if (fine) k.text('Biological Sciences', mid, PL + 3.4, 0.4, 0.14, 0.03, C.signText, 0.75);
    else if (k.lod) q(mid - 2.8, mid + 2.8, PL + 3.45, PL + 3.75, 0.15, C.signText);
    // grids of glass beside the doors and, taller, above
    if (k.lod) {
      grid(u0 + 0.8, mid - 4, PL + 0.7, PL + 3.0, 5, 3); grid(mid + 4, u1 - 0.8, PL + 0.7, PL + 3.0, 5, 3);
      grid(u0 + 0.8, mid - 4, PL + 4.6, PL + 9.6, 5, 5); grid(mid - 3.3, mid + 3.3, PL + 4.6, PL + 9.6, 6, 5); grid(mid + 4, u1 - 0.8, PL + 4.6, PL + 9.6, 5, 5);
    } else q(u0 + 0.8, u1 - 0.8, PL + 4.6, PL + 9.6, 0.03, C.glass);
  });

  // ---- roofs: the white part, solar panels ------------------------------------------------------
  const slab = (r, h, col) => { const [u0, v0] = toLocal([r[0], r[1]]), [u1, v1] = toLocal([r[2], r[3]]); k.box(u0, u1, v0, v1, top + 0.23, top + h, col); };
  slab(WHITE, 0.3, C.whiteRoof);
  if (k.lod) for (const p of PANELS) slab(p, 0.5, C.solar);

  // ---- the wood round it (a pattern, not a survey), kept off the entrance ----------------------
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[...toLocal([-152, 356]), 16]], C, { step: 21, seed: 229 });
}

export default { basis: 'pictures', id: 'w398078191', name: 'Division of Biological Sciences', origin: [-202.4, 304.5], deg: 0, build };
