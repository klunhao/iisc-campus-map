// Centre for Nano Science and Engineering, CeNSE (OSM w398078187). Evidence in ref/models.md.
//
// Seen in pictures (looked at, not kept):
// - the centre's own overview picture (cense.iisc.ac.in home page, cense-overview-01.png, 2024;
//   one-colour print): a tall white block whose face is a deep grid of square frames, six wide
//   and three high, glass set back in each, over a blank base that splays out to the ground;
//   beside it a lower wing of four storeys with recessed balconies and a darker ground floor, a
//   taller plain end, and a flat entrance canopy on columns in the corner between the two, with
//   globe lamps on posts;
// - two stills in a video about its winter school (YouTube 7T9qDXJU8_c, "Cense winter school 2025
//   | IISc, Bangalore", 2025): the same four-storey wing, white with a red ground floor and a
//   grey end; left of it a stair tower painted ochre, standing above the roof, with a tall red
//   panel carrying the CeNSE name in white; white walls with bands of windows under continuous
//   white sunshades; the long flat white canopy at the ground;
// - a gathering in the centre's gallery pictures (cense.iisc.ac.in/gallery, 2025): a hall with a
//   red tile floor under a white stretched-fabric roof.
// The aerial (looked at, not traced) matches the OSM outline: two blocks set at an angle, the
// north-east one's white roof crowded with plant and ducts (the clean rooms), the south-west one
// mostly under the white fabric roof, a paved forecourt in the angle between them.
// Four storeys: OSM levels, and the wing in the pictures.
// Still assumed: which faces the pictures show. They are placed where they fit the plan best:
// the gridded face and the ochre tower on the south-west block's forecourt side (the fabric
// roof is behind it), the balcony wing on the north-east block's forecourt side, the canopy in
// the corner between. The other faces (not seen) repeat the window bands. The gridded block's
// height and the fabric roof's shape are estimates.
// Not in the map yet: models.html?m=cense.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, stone, wood, offsetRing } from './parts.js';

const FRAME = [-130, 275, 0, 400];
const FLOORS = 4, FL = 3.6, PL = 0.3;
const PLANT = [[-98, 326, 4, 2.4], [-44, 352, 6, 2.6], [-36, 340, 4, 3.2], [-50, 330, 5, 2.2], [-28, 332, 3, 2.6]];   // x, y, half size, height
// corners of the outline the faces hang on (campus metres, OSM)
const SW_S = [-86.3, 289.6], SW_E = [-61.4, 316], NOTCH = [-65.9, 320.8], NE_W = [-52.4, 328.1], NE_S = [-39.1, 312.5];

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, white: C0.censeWall || '#ecebe6', ochre: C0.censeOchre || '#d9952e', red: C0.censeRed || '#c23a2e', grey: C0.censeGrey || '#7d7f80',
    blue: C0.censeGlass || '#4f6178', fabric: C0.censeFabric || '#f4f2ec' };
  stone(k, C.granite);
  const fine = k.lod > 1;
  const fp = b.footprint.map(toLocal), top = PL + FL * FLOORS;
  const q = (u0, u1, h0, h1, d, col) => k.poly([[u0, d, h0], [u1, d, h0], [u1, d, h1], [u0, d, h1]], col, [(u0 + u1) / 2, d - 1, (h0 + h1) / 2]);
  // a frame on the face from a to c (local points), u along it, +v out of the building (the
  // outside is on the left going from a to c)
  const face = (a, c, fn) => { const p = toLocal(a), r = toLocal(c); k.frame(p[0], p[1], Math.atan2(r[1] - p[1], r[0] - p[0]) * 180 / Math.PI, () => fn(Math.hypot(r[0] - p[0], r[1] - p[1]))); };
  const isFace = (i, a, c) => { const p = fp[i], r = fp[(i + 1) % fp.length], A = toLocal(a), B = toLocal(c), near = (m, n) => Math.hypot(m[0] - n[0], m[1] - n[1]) < 1; return (near(p, A) && near(r, B)) || (near(p, B) && near(r, A)); };

  k.prism(offsetRing(fp, 0.4), 0, PL, C.granite);
  k.lift(PL, () => shell(k, fp, [], { fl: FL, floors: FLOORS, wall: C.white, trim: C.trim, roof: C.whiteRoof, parapet: C.trim }));

  // ---- window bands under continuous white sunshades (seen on the forecourt side; repeated) ----
  const band = (u0, u1, f0 = 0, f1 = FLOORS) => {
    if (u1 - u0 < 3) return;
    const n = Math.max(1, Math.round((u1 - u0) / 4)), p = (u1 - u0) / n;
    for (let f = f0; f < f1; f++) {
      const h = PL + f * FL + 1.0;
      if (!k.lod) { q(u0 + 0.6, u1 - 0.6, h, h + 1.4, 0.03, C.blue); continue; }
      for (let j = 0; j < n; j++) { const c = u0 + (j + 0.5) * p; q(c - p * 0.34, c + p * 0.34, h, h + 1.4, 0.03, C.blue); if (fine) q(c - 0.04, c + 0.04, h, h + 1.4, 0.05, C.trim); }
      k.box(u0 + 0.3, u1 - 0.3, 0, 0.6, h + 1.5, h + 1.62, C.trim);
    }
  };
  k.edges(fp, (len, i) => {
    if (isFace(i, SW_S, SW_E) || isFace(i, NE_W, NE_S) || isFace(i, SW_E, NOTCH)) return;   // these have their own faces
    if (isFace(i, NOTCH, NE_W)) return band(0, len, 1);                                    // above the canopy
    band(0, len);
  });

  // ---- the south-west block's forecourt face: ochre stair tower, then the gridded face ---------
  face(SW_E, SW_S, (len) => {
    // the stair tower: ochre, above the roof, small windows; the red panel with the name
    const t0 = 0.4, t1 = 6.6, th = top + 2.6;
    k.box(t0, t1, -4, 0.5, 0, th, C.ochre);
    k.box(t0 - 0.1, t1 + 0.1, -4.1, 0.6, th, th + 0.2, C.ochre);
    if (k.lod) for (let f = 1; f < FLOORS; f++) q(t1 - 2.2, t1 - 0.9, PL + f * FL + 1.2, PL + f * FL + 2.3, 0.53, f % 2 ? C.blue : C.trim);
    k.box(t1 - 0.2, t1 + 3.2, 0, 0.7, PL, PL + FL * 2.1, C.red);                           // the name panel
    if (fine) k.text('CeNSE', t1 + 1.5, PL + FL * 1.25, 0.6, 0.7, 0.04, C.signText, 0.8);
    else if (k.lod) q(t1 + 0.4, t1 + 2.6, PL + FL * 1.25, PL + FL * 1.25 + 0.6, 0.72, C.signText);
    band(t1 + 3.2, 11.5);
    // the gridded face: six by three square frames standing out, glass behind, on a splayed base
    const g0 = 11.5, g1 = len - 0.6, base = PL + 4.6, gt = top + 1.4, D = 0.9, nu = 6, nh = 3;
    k.box(g0, g1, -1.5, 0.05, top, gt, C.white);                                           // it stands above the roof
    q(g0, g1, base, gt - 0.6, 0.06, C.blue);
    for (let i = 0; i <= nu; i++) { const u = g0 + (g1 - g0) * i / nu, w = i === 0 || i === nu ? 0.5 : 0.3; k.box(u - w, u + w, 0, D, base, gt, C.white); }
    for (let j = 0; j <= nh; j++) { const h = base + (gt - 0.6 - base) * j / nh; k.box(g0, g1, 0, D, h - (j === nh ? 0 : 0.3), h + (j === nh ? 0.6 : 0.3), C.white); }
    if (fine) for (let i = 0; i < nu; i++) { const u = g0 + (g1 - g0) * (i + 0.5) / nu; q(u - 0.03, u + 0.03, base, gt - 0.6, 0.08, C.frame); }
    const S = 2.6;                                                                         // the base splays this far out at the ground
    k.poly([[g0, S, 0], [g1, S, 0], [g1, D, base], [g0, D, base]], C.white, [(g0 + g1) / 2, 0, 1]);
    for (const u of [g0, g1]) k.poly([[u, 0, 0], [u, S, 0], [u, D, base], [u, 0, base]], C.white, [(g0 + g1) / 2, 0.5, 1]);
  });
  // the short return beside the tower: grey
  face(NOTCH, SW_E, (len) => q(0, len, PL, top, 0.03, C.grey));

  // ---- the north-east block's forecourt face: the balcony wing ---------------------------------
  face(NE_S, NE_W, (len) => {
    k.box(0, 3.4, -3, 0.35, 0, top + 1.8, C.grey);                                         // the taller grey end
    k.box(3.4, len, 0, 0.06, PL, PL + FL, C.red);                                          // red ground floor
    if (k.lod) for (let u = 5; u < len - 2; u += 4) q(u - 0.7, u + 0.7, PL + 1.0, PL + 2.3, 0.08, C.blue);
    const n = Math.max(2, Math.round((len - 3.4) / 4.2)), p = (len - 3.4) / n;
    for (let f = 1; f < FLOORS; f++) {
      const h = PL + f * FL;
      for (let j = 0; j < n; j++) {
        const u = 3.4 + j * p;
        if (j % 2) { if (k.lod) q(u + p * 0.2, u + p * 0.8, h + 1.0, h + 2.4, 0.03, C.blue); continue; }
        q(u + 0.3, u + p - 0.3, h + 0.15, h + 2.7, 0.03, C.darkGlass);                     // a recessed balcony
        k.box(u + 0.2, u + p - 0.2, 0, 0.12, h + 0.1, h + 1.0, C.white);                   // its solid front
      }
      if (k.lod) k.box(3.4, len, 0, 0.6, h + 2.85, h + 2.97, C.trim);                      // sunshade band
    }
  });

  // ---- the entrance canopy in the corner, and globe lamps --------------------------------------
  face(NE_W, NOTCH, (len) => {
    k.box(-3, len, 0, 5.2, PL + 3.2, PL + 3.5, C.trim);
    for (let i = 0, n = 4; i <= n; i++) k.cyl(-2.6 + (len + 2.2) * i / n, 4.8, 0, PL + 3.2, 0.2, 0.2, C.trim, k.lod ? 10 : 6);
    k.box(len / 2 - 4, len / 2 + 4, 0, 3, 0, PL, C.granite);
    k.box(len / 2 - 1.6, len / 2 + 1.6, -0.03, 0.06, PL, PL + 2.6, C.blue);                // glass doors
    if (k.lod) { q(1, len / 2 - 2.4, PL + 1.0, PL + 2.4, 0.03, C.blue); q(len / 2 + 2.4, len - 1, PL + 1.0, PL + 2.4, 0.03, C.blue); }
    if (k.lod) for (const u of [-6, len * 0.5, len + 4]) { k.cyl(u, 11, 0, 3.4, 0.07, 0.06, C.rail, 6); k.sphere(u, 11, 3.7, 0.36, C.trim, 8, 6); }
  });

  // ---- roofs: the white stretched-fabric roof over the south-west block's hall; plant ----------
  face(SW_S, SW_E, () => {                                // here +v runs into the block
    for (let i = 0; i < 3; i++) k.roof(2.5, 26, 2.5 + i * 9.2, 2.5 + (i + 1) * 9.2, top + 0.9, top + 2.7, 'u', C.fabric, { over: 0 });
  });
  for (const [x, y, r, h] of PLANT) { const [u, v] = toLocal([x, y]); k.box(u - r, u + r, v - r * 0.7, v + r * 0.7, top + 0.2, top + h, C.concrete); if (k.lod) k.cyl(u + r * 0.5, v, top + h, top + h + 1.2, 0.5, 0.5, C.rail, 8); }

  // ---- the wood round it (a pattern, not a survey), off the forecourt --------------------------
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[...toLocal([-48, 306]), 24]], C, { step: 17, seed: 233 });
}

export default { basis: 'pictures', id: 'w398078187', name: 'Centre for Nano Science and Engineering', origin: [-64.5, 330.5], deg: 0, build };
