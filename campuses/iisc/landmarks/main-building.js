// IISc Main Building (OSM w93585381), on its OSM footprint, modelled from the photos in ref/photos
// (commons-IISC_Bengaluru_main_building_2026, -IISC_Bangalore_01, -IISc_convo_hall_2 (a frontal
// view), -IISc_Admin_Building, -IISc_Main_Building, -IISc_main_building_HDR_2017, -FacultyHall_IISc)
// and ref/landmarks.md (owner: landmarks).
//
// Silver-grey granite ashlar, terracotta Mangalore-tile roofs, front to the NORTH (towards the
// J.N. Tata memorial). From the front: two wings of 8 round arches under 8 tall windows; end
// pavilions with pedimented gables (the east one is the Faculty Hall, whose own roof runs east-west
// and ends in a gable with a big arched window); the centre: a pedimented bay (porch on two Ionic
// columns, balcony, giant round-headed window in a deep arched recess) between two narrower flank
// bays that carry the bell turrets. Behind it the tower: a granite shaft with corner piers, a
// recessed panel and three slit windows, a bracketed cornice, a belfry stage with paired columns
// and a balcony, an octagonal lantern and a small ribbed stone dome. No clock.
//
// Sizes. Widths come from the OSM outline (wings 24.4 and 27.3 m, 8 arches each, so a 3.05-3.4 m
// pitch; centre 17 m: 7.8 m pedimented bay and two 4.6 m flank bays, from the frontal photo).
// Heights come from the frontal photos (IISc_convo_hall_2, IISc_Admin_Building) scaled by the
// facade: eave 12 m, sill band 7.15 m, upper windows 7.55-10.35 m, arch crowns 4.6 m; the Faculty
// Hall front from FacultyHall_IISc. The tower is measured in convo_hall_2 with a pinhole camera
// fitted to the facade: no plausible focal length puts the finial above about 39 m, and the
// photos' proportions (crown about 1.1 shaft widths, shaft about 1.4 widths above the roof, a 7 m
// shaft with its cornice near 27 m) put it near 36 m. The IISc
// history ("The Main Building and Morris Travers") gives 150 ft (45.7 m), but as the height in
// Stevens' plan ("was to be crowned by an imposing 150-foot tower"); TOWER_TOP below rescales
// everything above the roofline if a measured height turns up.
//
// Local frame: origin = world (162.5, -437), u along the long axis (rotated -3.08 deg like the
// footprint), v towards the FRONT (north). Footprint in this frame:
//   west pavilion  u -45.2..-33.5  v -10.3..11.5
//   west wing      u -33.5.. -7.8  v  -7.0.. 8.15
//   centre         u  -7.8..  4.9  v  -8.0.. 8.1  (porch u -6.1..4.9 to v 11.75; rear stair u -7.8..-3.5 to v -10.3)
//   east wing      u   4.9.. 35.2  v -10.9.. 8.0
//   east pavilion  u  35.2.. 47.0  v -10.9..10.9
import { PAT } from '../../../src/world3d/landmarks/kit.js';

export const MAIN = { id: 'w93585381', origin: [162.5, -437], deg: -3.08 };

const AX = -0.6;           // centre line of the porch and the tower
const FRONT = 8.1;         // arcade face of the wings
const FLANK = 9.0;         // face of the flank bays under the turrets
const BAYF = 10.4;         // face of the pedimented bay
const BAY = 3.9;           // half width of the pedimented bay
const CB = 8.5;            // half width of the centre (pedimented bay + flank bays)
const FLOOR = 0.45, MID = 7.15, EAVE = 12.0, CORN = 12.6;   // MID: the sill band under the upper windows
const UPPER = 7.55, UPPER_H = 2.8;                           // upper windows (frontal photo: 7.4..10.1 at an 11.7 m eave)
const ROOF_BACK = -7.0;    // both wings carry the same main roof over v -7 .. FRONT
const PITCH = Math.tan(30 * Math.PI / 180);
const TOWER_V = 1.2;       // tower centre, about mid-depth, behind the pedimented bay
const TOWER_TOP = 36.2;    // finial; everything above the centre roof scales with it
const STATUE = [159.7, -387.19];          // OSM node "Jamsetji Tata Statue"
const FORECOURT_AREA = 'w1319188507';     // OSM rectangle between the facade and the memorial
const GROUND_Y = 0.26;                    // above ground.js's flat fills (0.02..0.2)
const PORCH_APRON = [BAYF + 2.5, BAYF + 6.5];

function colours(C) {
  return {
    ...C,
    granite: C.granite || C.stone, light: C.graniteLight || C.stoneLight, shade: C.graniteShade || C.stoneShade,
    deep: C.graniteDeep || '#8f8c85', tile: C.mainTile || C.tile, tile2: C.mainTile2 || '#b85a3a',
    tileNew: C.mainTileNew || '#cf7a4f', ridge: C.mainRidge || '#8f4632',
    frame: C.mainFrame || C.frame, glass: C.mainGlass || C.glass,
    veranda: C.veranda || '#e8e3d7', bell: C.bell || '#6b6148',
  };
}

// --------------------------------------------------------------------------- wings
function wing(k, C, u0, u1, vBack) {
  const n = 8, p = (u1 - u0) / n, inner = FRONT - 3.0;
  const rise = (FRONT - ROOF_BACK) / 2 * PITCH;
  const springing = 3.6, aw = p * 0.63;
  k.box(u0, u1, ROOF_BACK, inner, 0, EAVE, C.granite);                  // rooms
  k.box(u0, u1, inner, FRONT, MID, EAVE, C.granite);                     // upper floor over the veranda
  k.box(u0, u1, inner, FRONT, 0, FLOOR, C.shade);                        // veranda floor
  k.box(u0, u1, inner, inner + 0.06, FLOOR, MID, C.veranda);             // whitewashed veranda wall
  k.box(u0, u1, inner, FRONT - 0.6, MID - 0.22, MID, C.veranda);         // veranda ceiling
  k.box(u0, u1, FRONT, FRONT + 0.5, 0, 0.3, C.light);                    // long steps
  k.box(u0, u1, FRONT + 0.5, FRONT + 1.0, 0, 0.15, C.light);
  if (vBack < ROOF_BACK - 0.5) {                                          // east wing: deeper rear range under a lean-to
    k.box(u0, u1, vBack, ROOF_BACK, 0, 9.8, C.granite);
    k.poly([[u0, vBack - 0.5, 9.65], [u1, vBack - 0.5, 9.65], [u1, ROOF_BACK + 0.2, EAVE - 0.1], [u0, ROOF_BACK + 0.2, EAVE - 0.1]], C.tile2, [(u0 + u1) / 2, (vBack + ROOF_BACK) / 2, 0]);
    k.box(u0, u1, vBack - 0.3, vBack, 9.4, 9.8, C.light);
  }
  k.frame(0, FRONT, 0, () => {
    const arches = [];
    for (let i = 0; i < n; i++) arches.push({ u: u0 + (i + 0.5) * p, w: aw, h0: FLOOR, hs: springing });
    k.wall(u0, u1, FLOOR, MID, 0.7, C.granite, arches);
    for (let i = 0; i < n; i++) {
      const u = u0 + (i + 0.5) * p;
      k.ring(u, aw, springing, 0.34, C.light, 0.05);                                       // voussoirs
      k.box(u - 0.2, u + 0.2, 0, 0.1, springing + aw / 2 - 0.05, springing + aw / 2 + 0.45, C.light);   // keystone
      if (i % 2 === 1) k.box(u - 0.5, u + 0.5, -3.0 + 0.06, -2.9, FLOOR, FLOOR + 2.5, C.door);      // doors on the veranda wall
      k.win(u, UPPER, 1.3, UPPER_H, C, { surround: C.light });                            // upper window in its architrave
    }
    for (let i = 0; i <= n; i++) {                                                         // banded piers, impost, bases
      const u = u0 + i * p, w = p - aw, a = Math.max(u0, u - w / 2), b = Math.min(u1, u + w / 2);
      for (const h of [1.3, 2.05, 2.8]) k.box(a, b, 0, 0.05, h, h + 0.1, C.shade);
      k.box(a - 0.06, b + 0.06, 0, 0.12, springing - 0.12, springing + 0.06, C.light);
      k.box(a - 0.08, b + 0.08, 0, 0.12, FLOOR, FLOOR + 0.35, C.light);
    }
    k.box(u0, u1, 0, 0.2, MID - 0.12, MID + 0.22, C.light);                                // string course
    k.box(u0, u1, 0, 0.42, EAVE - 0.42, EAVE, C.light);                                     // eaves cornice
  });
  k.frame(0, ROOF_BACK, 180, () => k.box(-u1, -u0, 0, 0.35, EAVE - 0.38, EAVE, C.light));
  k.frame(0, vBack, 180, () => {                                                            // rear: two rows of windows
    const deep = vBack < ROOF_BACK - 0.5;
    for (let i = 0; i < n; i++) {
      const u = -(u0 + (i + 0.5) * p);
      k.win(u, 1.7, 1.15, 2.5, C);
      k.win(u, deep ? 5.9 : UPPER, 1.15, deep ? 2.4 : 2.7, C);
    }
    const band = deep ? 5.25 : MID;
    k.box(-u1, -u0, 0, 0.18, band - 0.12, band + 0.18, C.light);
  });
  k.roof(u0, u1, ROOF_BACK, FRONT, EAVE, EAVE + rise, 'u', C.tile, { over: 0.7, color2: C.tile2, courses: 9, gable: C.granite });
  const vm = (ROOF_BACK + FRONT) / 2;
  k.box(u0, u1, vm - 0.2, vm + 0.2, EAVE + rise - 0.12, EAVE + rise + 0.16, C.ridge);       // ridge tiles
  k.box(u0, u1, FRONT + 0.52, FRONT + 0.74, EAVE - 0.62, EAVE - 0.4, C.light);             // pale gutter line
}

// --------------------------------------------------------------------------- end pavilions
// A tall hall (ridge east-west, ending in a gable with a big arched window on the outer end)
// with a full-width gabled bay to the north: the broken pediment, a blind arch rising into it
// with a lunette, three tall windows over three small ones and a blank plaque (FacultyHall photo).
function pavilion(k, C, u0, u1, v0, v1, outer) {
  const top = CORN, w = u1 - u0, um = (u0 + u1) / 2;
  const vh = v1 - 6.0;                                     // back of the front gable bay
  const hallRise = (vh - v0) / 2 * PITCH, hallRidge = top + 0.1 + hallRise, hallV = (v0 + vh) / 2;
  const bayRidge = top + 0.1 + (w / 2) * PITCH;
  k.box(u0, u1, v0, v1, 0, top, C.granite);
  k.box(u0 - 0.15, u1 + 0.15, v0 - 0.15, v1 + 0.15, 0, 0.6, C.shade);              // plinth
  k.box(u0 - 0.35, u1 + 0.35, v0 - 0.35, vh, top - 0.3, top + 0.1, C.light);       // cornice, sides and back
  for (const u of [u0, u1]) k.box(u - 0.35, u + 0.35, vh, v1 + 0.35, top - 0.3, top + 0.1, C.light);
  k.roof(u0, u1, v0, vh, top + 0.1, hallRidge, 'u', C.tile, { over: 0.5, color2: C.tile2, courses: 8, gable: C.granite });
  k.box(u0 - 0.5, u1 + 0.5, hallV - 0.2, hallV + 0.2, hallRidge - 0.1, hallRidge + 0.16, C.ridge);
  k.roof(u0, u1, hallV, v1, top + 0.1, bayRidge, 'v', C.tileNew, { over: 0.45, color2: C.tile, courses: 6, gable: C.granite });
  k.box(um - 0.2, um + 0.2, hallV, v1 + 0.45, bayRidge - 0.1, bayRidge + 0.15, C.ridge);

  k.frame(0, v1, 0, () => {
    const aw = 5.0, spring = 11.9, ar = aw / 2, foot = MID + 0.25;   // blind arch about 5 m wide (photo)
    for (const [a, b] of [[u0, u0 + 1.0], [u1 - 1.0, u1]]) {                          // quoined corners
      k.box(a, b, 0, 0.16, 0.6, top - 0.3, C.light);
      for (let h = 1.1; h < top - 0.5; h += 1.16) k.box(a - 0.04, b + 0.04, 0.12, 0.2, h, h + 0.08, C.shade);
    }
    k.box(u0 - 0.35, u0 + 1.3, -0.3, 0.42, top - 0.3, top + 0.1, C.light);           // cornice returns (broken pediment)
    k.box(u1 - 1.3, u1 + 0.35, -0.3, 0.42, top - 0.3, top + 0.1, C.light);
    k.pediment(u0 + 0.05, u1 - 0.05, -0.3, 0.05, top + 0.1, bayRidge - 0.05, C.granite);   // tympanum
    k.rake(u0 - 0.45, u1 + 0.45, -0.4, 0.42, top - 0.05, bayRidge + 0.25, 0.42, C.light);
    k.cyl(um, 0.05, bayRidge + 0.4, bayRidge + 0.95, 0.16, 0.08, C.light, 6);          // finial
    k.panel(um, aw, foot, spring, C.shade, 0.065);                                       // blind arch (in front of the tympanum face)
    k.ring(um, aw, spring, 0.42, C.light, 0.09, foot);
    k.box(um - 0.25, um + 0.25, 0, 0.13, spring + ar - 0.1, spring + ar + 0.5, C.light);   // keystone
    k.panel(um, aw - 0.8, spring + 0.05, spring + 0.05, C.frame, 0.1);                   // glazed lunette in three lights
    k.panel(um, aw - 1.1, spring + 0.12, spring + 0.12, C.glass, 0.13);
    for (const s of [-1, 1]) k.box(um + s * 0.62 - 0.05, um + s * 0.62 + 0.05, 0.1, 0.16, spring + 0.12, spring + 0.12 + (ar - 0.55) * 0.93, C.frame);
    k.box(um - ar + 0.4, um + ar - 0.4, 0.1, 0.16, spring + 0.02, spring + 0.14, C.frame);
    for (const s of [-1, 0, 1]) k.win(um + s * 1.45, 8.0, 0.88, 3.2, C, { sill: false });  // three tall windows
    k.box(um - 2.2, um + 2.2, 0, 0.26, 7.6, 7.85, C.light);
    k.box(u0 + 1.0, u1 - 1.0, 0, 0.2, MID - 0.12, MID + 0.15, C.light);                    // string course
    for (const s of [-1, 0, 1]) k.win(um + s * 1.45, 3.3, 0.85, 2.4, C, { bars: false });  // three small windows
    k.box(um - 2.1, um + 2.1, 0, 0.1, 0.95, 2.4, C.light);                                 // blank plaque
  });
  // outer end: the hall's gable with its big arched window; two rows of windows below
  k.frame(outer > 0 ? u1 : u0, 0, outer > 0 ? -90 : 90, () => {
    const lu = (v) => (outer > 0 ? -v : v);                // local u of a plan v on this wall
    const a = Math.min(lu(v0), lu(v1)), len = Math.abs(v1 - v0);
    k.rake(Math.min(lu(v0), lu(vh)) - 0.4, Math.max(lu(v0), lu(vh)) + 0.4, -0.4, 0.42, top - 0.05, hallRidge + 0.25, 0.42, C.light);
    const gu = lu(hallV);
    k.panel(gu, 3.4, top + 0.3, top + 1.95, C.frame, 0.1);                                // the hall's arched window
    k.panel(gu, 3.1, top + 0.45, top + 1.95, C.glass, 0.13);
    k.ring(gu, 3.4, top + 1.95, 0.32, C.light, 0.06, top + 0.3);
    k.box(gu - 0.05, gu + 0.05, 0.1, 0.16, top + 0.45, top + 3.4, C.frame);
    k.cyl(gu, 0.05, hallRidge + 0.4, hallRidge + 0.95, 0.16, 0.08, C.light, 6);
    const n = 6, pp = len / n;
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * pp;
      k.win(u, 1.75, 1.1, 2.4, C); k.win(u, UPPER, 1.1, UPPER_H, C);
    }
    k.box(a, a + len, 0, 0.18, MID - 0.12, MID + 0.15, C.light);
    for (const e of [a, a + len - 1.0]) k.box(e, e + 1.0, 0, 0.14, 0.6, top - 0.3, C.light);
  });
  k.frame(0, v0, 180, () => {                                                            // rear
    for (let i = 0; i < 3; i++) { const u = -(u0 + (i + 0.5) * w / 3); k.win(u, 1.75, 1.1, 2.4, C); k.win(u, UPPER, 1.1, 2.7, C); }
  });
}

// --------------------------------------------------------------------------- turrets
// Square bell turret on a plain pedestal: an arched opening on each face between pilasters,
// a small pediment over each, a stepped cap. A dark belfry with the bell hanging in it.
function turret(k, C, uc, vc, base) {
  const s = 1.65, b0 = base + 1.2, b1 = base + 4.0;
  k.box(uc - s, uc + s, vc - s, vc + s, base, b0, C.granite);
  k.box(uc - s - 0.14, uc + s + 0.14, vc - s - 0.14, vc + s + 0.14, b0 - 0.22, b0, C.light);
  k.box(uc - 1.05, uc + 1.05, vc - 1.05, vc + 1.05, b0, b1, C.deep);
  for (const deg of [0, 90, 180, 270]) k.frame(uc, vc, deg, () => k.frame(0, s, 0, () => {
    k.wall(-s, s, b0, b1, 0.32, C.granite, [{ u: 0, w: 1.45, h0: b0, hs: b1 - 1.15 }]);
    k.ring(0, 1.45, b1 - 1.15, 0.22, C.light, 0.05, b1 - 1.3);
    k.box(-s, -s + 0.38, 0, 0.1, b0, b1, C.light);                                       // corner pilasters
    k.box(s - 0.38, s, 0, 0.1, b0, b1, C.light);
    k.pediment(-1.25, 1.25, -0.35, 0.26, b1 + 0.38, b1 + 1.0, C.light);                  // small pediment per face
  }));
  k.cyl(uc, vc, b1 - 1.95, b1 - 1.25, 0.46, 0.22, C.bell, 8);                             // the bell, hung in the opening
  k.box(uc - 0.05, uc + 0.05, vc - 0.05, vc + 0.05, b1 - 1.25, b1 - 0.9, C.deep);
  k.box(uc - s - 0.3, uc + s + 0.3, vc - s - 0.3, vc + s + 0.3, b1, b1 + 0.38, C.light);   // cornice
  k.box(uc - 1.3, uc + 1.3, vc - 1.3, vc + 1.3, b1 + 0.38, b1 + 1.0, C.granite);           // stepped cap
  k.box(uc - 1.0, uc + 1.0, vc - 1.0, vc + 1.0, b1 + 1.0, b1 + 1.45, C.light);
  k.box(uc - 0.65, uc + 0.65, vc - 0.65, vc + 0.65, b1 + 1.45, b1 + 1.8, C.granite);
  k.pyramid(uc, vc, b1 + 1.8, b1 + 2.15, 1.0, 1.0, C.light);
  k.sphere(uc, vc, b1 + 2.25, 0.14, C.light, 6, 4);
}

// --------------------------------------------------------------------------- tower
function frustum(k, a, b, color) {                         // 4 bottom + 4 top corners [u, v, h]
  const ins = [(a[0][0] + a[2][0]) / 2, (a[0][1] + a[2][1]) / 2, (a[0][2] + b[0][2]) / 2];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.poly([a[i], a[j], b[j], b[i]], color, ins); }
  k.poly(b, color, ins);
}
function sq(uc, vc, hw, h) { return [[uc - hw, vc - hw, h], [uc + hw, vc - hw, h], [uc + hw, vc + hw, h], [uc - hw, vc + hw, h]]; }

function tower(k, C, uc, vc) {
  // vertical stations as drawn for a 36.2 m finial; above the roofline they scale with TOWER_TOP
  const ROOFLINE = 17;
  const z = (h) => (h <= ROOFLINE ? h : ROOFLINE + (h - ROOFLINE) * (TOWER_TOP - ROOFLINE) / (36.2 - ROOFLINE));
  const SH = z(27.0), w0 = 7.0, w1 = 6.6, pr = 0.2, pier = 1.2;
  const half = (h) => w0 / 2 - (w0 - w1) / 2 * (h / SH);
  // shaft: a recessed panel between four battered corner piers
  frustum(k, sq(uc, vc, w0 / 2 - pr, 0), sq(uc, vc, w1 / 2 - pr, SH), C.granite);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const c = (hw, h) => { const o = hw - pier / 2; return sq(uc + su * o, vc + sv * o, pier / 2, h); };
    frustum(k, c(w0 / 2, 0), c(w1 / 2, SH), C.granite);
  }
  for (const deg of [0, 90, 180, 270]) k.frame(uc, vc, deg, () => {
    const f = (h) => half(h) - pr;
    const hp = SH - 1.9;                                                                     // head of the recessed panel
    k.box(-half(hp) + pier - 0.05, half(hp) - pier + 0.05, f(hp) - 0.05, f(hp) + pr, hp - 0.5, SH, C.granite);
    for (const h of [z(18.1), z(20.7), z(23.3)]) {                                         // three slit windows
      const v = f(h + 0.8);
      k.box(-0.55, 0.55, v - 0.1, v + 0.06, h - 0.25, h + 1.75, C.light);
      k.box(-0.3, 0.3, v - 0.1, v + 0.1, h, h + 1.5, C.frame);
      k.box(-0.22, 0.22, v - 0.1, v + 0.13, h + 0.08, h + 1.42, C.glass);
    }
    const vt = half(SH);
    for (const u of [-2.25, -1.6, 1.6, 2.25]) k.taper(u, vt + 0.22, SH - 1.15, SH, 0.32, 0.3, 0.32, 0.75, C.light);   // paired brackets
  });
  k.box(uc - 3.75, uc + 3.75, vc - 3.75, vc + 3.75, SH, SH + 0.45, C.light);              // bracketed cornice
  k.box(uc - 3.35, uc + 3.35, vc - 3.35, vc + 3.35, SH + 0.45, SH + 0.75, C.granite);

  // belfry stage: chamfered core, paired columns at each corner, a balcony and window per face
  const B0 = SH + 0.75, B1 = z(31.4), bh = B1 - B0;
  k.chamfered(uc, vc, B0, B1 - 0.55, 5.0, 1.0, C.granite);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    for (const [cu, cv] of [[2.65, 1.75], [1.75, 2.65]]) {
      const u = uc + su * cu, v = vc + sv * cv;
      k.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, B0, B0 + 0.3, C.light);
      k.cyl(u, v, B0 + 0.3, B1 - 0.95, 0.22, 0.19, C.light, 8);
      k.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, B1 - 0.95, B1 - 0.75, C.light);
    }
    k.box(uc + su * 1.4, uc + su * 3.0, vc + sv * 1.4, vc + sv * 3.0, B1 - 0.75, B1 - 0.3, C.granite);   // corner entablature
  }
  for (const deg of [0, 90, 180, 270]) k.frame(uc, vc, deg, () => k.frame(0, 2.5, 0, () => {
    const wh = bh - 1.55, wt = B0 + 0.75 + wh;
    k.win(0, B0 + 0.75, 1.15, wh, C, { sill: false });
    k.box(-1.35, 1.35, 0, 0.75, B0 + 0.05, B0 + 0.28, C.light);                             // balcony slab
    k.balustrade(-1.3, 1.3, 0.62, B0 + 0.28, 0.78, C.light, { depth: 0.22, pitch: 0.3 });
    k.box(-1.0, 1.0, 0, 0.3, wt + 0.02, wt + 0.18, C.light);                                 // window hood
    k.pediment(-1.1, 1.1, 0, 0.3, wt + 0.18, wt + 0.5, C.light);
  }));
  k.chamfered(uc, vc, B1 - 0.3, B1 + 0.1, 6.4, 1.3, C.light);                              // belfry cornice
  k.chamfered(uc, vc, B1 + 0.1, B1 + 0.3, 5.4, 1.1, C.granite);

  // octagonal lantern with arched openings on the main faces and pilasters on the diagonals
  const L0 = B1 + 0.3, L1 = z(34.0);
  k.cyl(uc, vc, L0, L0 + 0.3, 2.1, 2.1, C.light, 8);
  k.cyl(uc, vc, L0 + 0.3, L1 - 0.35, 1.8, 1.75, C.granite, 8);
  for (const deg of [0, 90, 180, 270]) k.frame(uc, vc, deg, () => k.frame(0, 1.62, 0, () => {
    const t = L1 - L0 - 1.2;
    k.panel(0, 0.85, L0 + 0.55, L0 + 0.55 + t - 0.42, C.deep, 0.1);
    k.ring(0, 0.85, L0 + 0.55 + t - 0.42, 0.18, C.light, 0.12, L0 + 0.55);
  }));
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * Math.PI / 2, r = 1.72;
    k.box(uc + r * Math.cos(a) - 0.17, uc + r * Math.cos(a) + 0.17, vc + r * Math.sin(a) - 0.17, vc + r * Math.sin(a) + 0.17, L0 + 0.3, L1 - 0.35, C.light);
  }
  k.cyl(uc, vc, L1 - 0.35, L1, 2.15, 2.2, C.light, 8);
  // small ribbed stone dome and finial
  const D0 = L1 + 0.22, top = TOWER_TOP;
  k.cyl(uc, vc, L1, D0, 1.75, 1.7, C.granite, 8);
  k.bellDome(uc, vc, D0, 1.68, (top - D0) * 0.62, C.light, 8);
  const dt = D0 + (top - D0) * 0.62;
  k.cyl(uc, vc, dt - 0.15, dt + 0.15, 0.3, 0.17, C.granite, 8);
  k.sphere(uc, vc, dt + 0.3, 0.17, C.light, 8, 5);
  k.cyl(uc, vc, dt + 0.4, top, 0.045, 0.03, C.bronze, 5);
}

// --------------------------------------------------------------------------- centre
// Front wall of a pedimented bay in the current frame (outer face v = 0, t deep): u0..u1 from h0
// to h1, then a gable to `apex` over the middle, with arched openings cut through.
function gableWall(k, u0, u1, h0, h1, apex, t, color, openings) {
  const T = k.T, s = new T.Shape();
  s.moveTo(u0, h0); s.lineTo(u1, h0); s.lineTo(u1, h1); s.lineTo((u0 + u1) / 2, apex); s.lineTo(u0, h1); s.lineTo(u0, h0);
  for (const o of openings) { const p = new T.Path(); k._archPath(p, o.u, o.w, o.h0, o.hs, true); s.holes.push(p); }
  const g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 9 });
  g.deleteAttribute('uv');
  return k.geo(g, color);
}

function centre(k, C) {
  const top = CORN, c = AX;
  // body behind the facade (to the OSM rear lines), the rear stair projection
  k.box(c - CB, c + CB, ROOF_BACK, FRONT, 0, top, C.granite);
  k.box(-7.8, 4.9, -8.04, ROOF_BACK, 0, top, C.granite);
  k.box(-7.8, -3.5, -10.3, -8.04, 0, EAVE, C.granite);
  k.roof(-7.8, -3.5, -10.3, -7.6, EAVE, EAVE + 1.6, 'v', C.tile, { hipA: 1.5, over: 0.3 });
  k.frame(0, -8.04, 180, () => { for (const u of [-c - 2.5, -c + 2.5]) { k.win(u, 1.75, 1.15, 2.5, C); k.win(u, UPPER, 1.15, 2.7, C); } });
  k.box(c - CB - 0.3, c + CB + 0.3, -8.35, FRONT, top - 0.35, top + 0.1, C.light);
  const cr = (FRONT + 8.04) / 2 * PITCH;
  k.roof(c - CB, c + CB, -8.04, FRONT, top + 0.1, top + 0.1 + cr, 'u', C.tile, { hipA: 3.0, hipB: 3.0, over: 0.4, color2: C.tile2, courses: 6 });

  // flank bays, each carrying a bell turret
  for (const s of [-1, 1]) {
    const a = c + s * BAY, b = c + s * CB, lo = Math.min(a, b), hi = Math.max(a, b);
    k.box(lo, hi, FRONT - 1, FLANK, 0, top, C.granite);
    k.box(lo - 0.3, hi + 0.3, FRONT - 1, FLANK + 0.35, top - 0.35, top + 0.1, C.light);    // cornice
    k.box(lo, hi, FRONT - 0.5, FLANK, top + 0.1, top + 0.5, C.granite);                    // parapet under the turret
    k.box(lo - 0.08, hi + 0.08, FRONT - 0.6, FLANK + 0.08, top + 0.5, top + 0.65, C.light);
    k.frame((a + b) / 2, FLANK, 0, () => {
      const hw = (hi - lo) / 2;
      for (const e of [-hw, hw - 0.9]) {                                                    // rusticated pilasters
        k.box(e, e + 0.9, 0, 0.15, 0.6, top - 0.35, C.light);
        for (let h = 1.1; h < top - 0.6; h += 1.16) k.box(e - 0.03, e + 0.93, 0.12, 0.19, h, h + 0.08, C.shade);
      }
      k.win(0, UPPER, 1.25, UPPER_H, C, { surround: C.light });
      k.win(0, 1.2, 1.05, 2.5, C, { surround: C.light });                                 // ground window with its own pediment
      k.box(-0.95, 0.95, 0, 0.32, 4.05, 4.25, C.light);
      k.pediment(-1.0, 1.0, 0, 0.32, 4.25, 4.85, C.light);
      k.box(-hw, hw, 0, 0.2, MID - 0.12, MID + 0.2, C.light);
      k.box(-hw, hw, 0, 0.1, 0, 0.6, C.shade);
    });
    turret(k, C, c + s * (BAY + CB) / 2, FLANK - 1.9, top + 0.65);
  }

  // the pedimented bay: a front wall with a deep arched recess for the giant window
  k.box(c - BAY, c + BAY, FRONT - 1, BAYF - 0.7, 0, top, C.granite);
  const ped = top + 0.1 + BAY * PITCH;                                                      // pediment apex (30 degrees)
  k.roof(c - BAY, c + BAY, TOWER_V, BAYF - 0.7, top + 0.1, ped - 0.1, 'v', C.tile, { over: 0.2, gable: C.granite });
  k.frame(c, BAYF, 0, () => {
    // the front wall and its gable in one piece, so the arched recess can rise through the
    // pediment's base (the pediment has only cornice returns at its ends, as in the photos)
    const rw = 3.3, rs = 11.45, r0 = 7.0, ws = 10.85;                                        // recess, window springing
    gableWall(k, -BAY, BAY, 0, top + 0.1, ped + 0.2, 0.7, C.granite, [{ u: 0, w: rw, h0: r0, hs: rs }]);
    k.ring(0, rw, rs, 0.45, C.light, 0.07, r0);
    k.box(-0.28, 0.28, 0, 0.14, rs + rw / 2 + 0.2, rs + rw / 2 + 0.75, C.light);             // keystone
    k.frame(0, -0.7, 0, () => {                                                              // inside the recess
      k.ring(0, 2.6, ws, 0.3, C.shade, 0.08, r0);                                            // second order round the window
      k.win(0, 7.85, 2.3, ws + 1.15 - 7.85, C, { arch: true, sill: false });
      k.box(-1.15, 1.15, 0.12, 0.2, ws - 0.1, ws, C.frame);                                  // transom and the fan above it
      k.panel(0, 1.0, ws, ws, C.frame, 0.16); k.panel(0, 0.8, ws + 0.05, ws + 0.05, C.glass, 0.19);
    });
    for (const s of [-1, 1]) {                                                               // giant pilasters
      const a = s * (BAY - 1.05), b = s * BAY, lo = Math.min(a, b), hi = Math.max(a, b);
      k.box(lo, hi, 0, 0.32, 0.6, top - 0.6, C.light);
      k.box(lo - 0.12, hi + 0.12, 0, 0.5, top - 0.6, top - 0.1, C.light);
      k.box(lo - 0.15, hi + 0.15, 0, 0.45, 0, 0.6, C.shade);
    }
    // balcony at the window's foot on brackets, a blank panel, then the porch on two Ionic columns
    k.box(-1.9, 1.9, 0, 1.05, 6.6, 6.9, C.light);
    k.balustrade(-1.8, 1.8, 0.88, 6.9, 0.95, C.light, { depth: 0.24, pitch: 0.34 });
    for (const u of [-1.8, 1.8]) k.box(u - 0.12, u + 0.12, 0.1, 1.0, 6.9, 7.85, C.light);
    for (const u of [-1.3, 0, 1.3]) k.taper(u, 0.45, 6.0, 6.6, 0.25, 0.4, 0.25, 0.9, C.light);   // brackets
    k.box(-1.7, 1.7, 0, 0.1, 5.1, 5.95, C.light);                                             // blank panel
    for (const u of [-1.45, 1.45]) {
      k.box(u - 0.36, u + 0.36, 0.7, 1.42, FLOOR, FLOOR + 0.3, C.light);
      k.cyl(u, 1.06, FLOOR + 0.3, 4.15, 0.26, 0.22, C.light, 10);
      k.box(u - 0.42, u + 0.42, 0.66, 1.46, 4.15, 4.4, C.light);                             // capital
    }
    k.box(-2.0, 2.0, 0, 1.6, 4.4, 4.85, C.light);                                            // entablature
    k.box(-2.15, 2.15, 0, 1.75, 4.85, 5.0, C.light);
    k.panel(0, 2.1, FLOOR, 3.9, C.frame, 0.08, false);                                       // double door
    k.panel(0, 1.8, FLOOR, 3.75, C.door, 0.12, false);
    k.box(-0.03, 0.03, 0.12, 0.15, FLOOR, 3.75, C.frame);
    k.box(-3.4, 3.4, 0, 2.5, 0, 0.15, C.light);                                              // steps
    k.box(-2.9, 2.9, 0, 1.95, 0.15, 0.3, C.light);
    k.box(-2.4, 2.4, 0, 1.45, 0.3, FLOOR, C.light);
    // pediment: tympanum, raking cornice, cornice over the pilasters, a small acroterion
    k.rake(-BAY - 0.5, BAY + 0.5, -0.45, 0.5, top - 0.15, ped + 0.25, 0.42, C.light);
    for (const s of [-1, 1]) k.box(s > 0 ? BAY - 1.4 : -BAY - 0.5, s > 0 ? BAY + 0.5 : -BAY + 1.4, -0.4, 0.5, top - 0.35, top + 0.05, C.light);   // cornice returns
    k.box(-0.3, 0.3, -0.2, 0.3, ped + 0.6, ped + 0.95, C.light);
    for (const s of [-1, 1]) {                                                               // clipped shrubs in planters by the door
      k.box(s * 2.9 - 0.5, s * 2.9 + 0.5, 1.4, 2.4, 0, 0.55, C.tileDark);
      k.sphere(s * 2.9, 1.9, 1.15, 0.75, C.hedge, 8, 6);
    }
  });

  tower(k, C, c, TOWER_V);
  // the national flag on a short pole on the ridge just behind the pediment (Admin Building photo)
  const fv = BAYF - 2.2, f0 = ped - 0.1;
  k.cyl(c, fv, f0 - 0.3, f0 + 3.3, 0.06, 0.045, C.white, 6);
  k.box(c + 0.05, c + 1.25, fv - 0.03, fv + 0.03, f0 + 2.85, f0 + 3.1, C.flagSaffron);
  k.box(c + 0.05, c + 1.25, fv - 0.03, fv + 0.03, f0 + 2.6, f0 + 2.85, C.white);
  k.box(c + 0.05, c + 1.25, fv - 0.03, fv + 0.03, f0 + 2.35, f0 + 2.6, C.flagGreen);
}

export function buildMainBuilding(k, C0) {
  const C = colours(C0);
  for (const col of [C.granite, C.light, C.shade, C.deep]) k.pattern(col, PAT.ashlar);
  wing(k, C, -33.49, AX - CB, -6.97);
  wing(k, C, AX + CB, 35.24, -10.94);
  k.box(4.9, AX + CB, -10.94, ROOF_BACK, 0, 9.8, C.granite);                               // east rear range runs in under the centre
  {                                                                                          // ... under the same lean-to, dying into the centre's rear wall
    const lean = (v) => 9.65 + (v + 11.44) * (EAVE - 0.1 - 9.65) / (ROOF_BACK + 0.2 + 11.44);
    k.poly([[4.9, -11.44, 9.65], [AX + CB, -11.44, 9.65], [AX + CB, -8.04, lean(-8.04)], [4.9, -8.04, lean(-8.04)]], C.tile2, [6.4, -9.5, 9.0]);
    k.poly([[4.9, -10.94, 9.8], [4.9, -8.04, 9.8], [4.9, -8.04, lean(-8.04) - 0.05]], C.granite, [5.5, -9.5, 9.9]);
    k.box(4.9, AX + CB, -11.24, -10.94, 9.4, 9.8, C.light);
  }
  pavilion(k, C, -45.16, -33.49, -10.28, 11.46, -1);
  pavilion(k, C, 35.24, 46.97, -10.94, 10.9, 1);
  centre(k, C);
  for (const [a, b] of [[-33.49, AX - CB], [AX + CB, 35.24]]) {                            // potted plants along the arcade steps
    const n = 8, p = (b - a) / n;
    for (let i = 1; i < n; i += 2) {
      const u = a + i * p;
      k.box(u - 0.3, u + 0.3, FRONT + 0.1, FRONT + 0.7, 0.3, 0.72, C.tileDark);
      if (k.lod) k.sphere(u, FRONT + 0.4, 1.05, 0.48, C.hedge, 7, 5);
    }
  }
}

// --------------------------------------------------------------------------- surroundings
// A band of width w just outside a ring (any winding), at height h: one quad per edge.
function kerb(d, ring, w, h, colour) {
  let a = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }
  const s = a > 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    if (L < 0.05) continue;
    const nx = (s * dy) / L * w, ny = (-s * dx) / L * w;
    // (each quad runs a band's width past its corners, so outer corners close)
    const ex = (dx / L) * w, ey = (dy / L) * w;
    d.flat([[p[0] - ex, p[1] - ey], [q[0] + ex, q[1] + ey], [q[0] + ex + nx, q[1] + ey + ny], [p[0] - ex + nx, p[1] - ey + ny]], h, colour);
  }
}

// Araucaria (the "Christmas tree" conifers by the facade and the memorial; see the photos).
export function araucaria(k, C, u, v, height = 24) {
  k.cyl(u, v, 0, height * 0.9, 0.45, 0.12, C.trunk, 6);
  const tiers = k.lod ? 9 : 6;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), h = height * (0.22 + 0.7 * t), r = 3.6 * (1 - t * 0.74);
    const g = new k.T.ConeGeometry(r, height * (k.lod ? 0.14 : 0.2), 9, 1);
    g.translate(u, h + height * 0.06, -v);
    k.geo(g, i % 2 ? C.pine : C.pineLight || '#4c8a5c');
  }
}

// J.N. Tata memorial (Gilbert Bayes, 1922; ref/landmarks.md §2 and the photo looking out of the
// Main Building's door, commons "IISc central office"). Local frame: origin at the OSM statue
// node, +v = north (away from the Main Building). Five broad steps on the building side; at
// their top a low parapet with the bronze emblem between two short square piers; the tall pale
// pedestal with the founder in bronze facing the building and two bronze figures at its foot;
// behind, a curved stone wall (exedra), concave towards the building, ending in square piers
// whose bronze reliefs ("Calliope and Minerva", "Juno and Vulcan") face the forecourt between
// black granite columns.
export function buildMemorial(k, C) {
  const st = C.memorial || C.stoneLight, sh = C.memorialShade || C.stoneShade, bz = C.bronze, blk = '#3a3d3b';
  const P = 0.75;                                              // platform height: five 15 cm steps
  for (let i = 0; i < 5; i++) k.box(-8.4 + i * 0.12, 8.4 - i * 0.12, -5.4 + i * 0.4, 1.2, i * 0.15, (i + 1) * 0.15, st);
  const cv = -0.6, R = 6.0, a0 = 12, a1 = 168;                 // the exedra and the half disc under it
  const disc = [];
  for (let i = 0; i <= 12; i++) { const a = (a0 + (a1 - a0) * i / 12) * Math.PI / 180; disc.push([(R + 0.7) * Math.cos(a), cv + (R + 0.7) * Math.sin(a)]); }
  k.prism(disc, 0.3, P, st);
  const segs = 11;
  for (let i = 0; i < segs; i++) {
    const a = (a0 + (i + 0.5) * (a1 - a0) / segs) * Math.PI / 180, len = R * ((a1 - a0) / segs) * Math.PI / 180 + 0.14;
    k.frame(R * Math.cos(a), cv + R * Math.sin(a), a * 180 / Math.PI - 90, () => {
      k.box(-len / 2, len / 2, -0.3, 0.3, P, P + 1.45, st);
      k.box(-len / 2 - 0.02, len / 2 + 0.02, -0.4, 0.4, P + 1.45, P + 1.66, sh);
    });
  }
  for (const a of [a0, a1]) {                                  // end piers: bronze relief between black columns
    const r = a * Math.PI / 180, u = R * Math.cos(r), v = cv + R * Math.sin(r);
    k.box(u - 1.15, u + 1.15, v - 0.85, v + 0.85, P, P + 2.6, st);
    k.box(u - 1.3, u + 1.3, v - 1.0, v + 1.0, P + 2.6, P + 2.95, sh);
    k.box(u - 0.62, u + 0.62, v - 0.95, v - 0.85, P + 0.35, P + 2.3, bz);
    for (const s of [-1, 1]) {
      k.cyl(u + s * 0.86, v - 0.98, P + 0.2, P + 2.35, 0.17, 0.16, blk, 8);
      k.box(u + s * 0.86 - 0.24, u + s * 0.86 + 0.24, v - 1.2, v - 0.76, P + 2.35, P + 2.55, st);   // capitals
    }
  }
  k.box(-1.5, 1.5, -1.4, 1.4, P, P + 0.9, st);                 // pedestal
  k.box(-1.25, 1.25, -1.15, 1.15, P + 0.9, P + 1.2, sh);
  k.box(-0.85, 0.85, -0.85, 0.85, P + 1.2, P + 4.0, st);
  k.box(-1.08, 1.08, -1.08, 1.08, P + 4.0, P + 4.32, sh);
  k.box(-0.95, 0.95, -0.95, 0.95, P + 4.32, P + 4.5, st);
  const F = P + 4.5;                                           // the founder in a long coat and a tall cap, facing the building (-v)
  k.cyl(0, 0.02, F, F + 0.25, 0.5, 0.48, bz, 10);              // hem
  k.cyl(0, 0.02, F + 0.25, F + 1.45, 0.48, 0.33, bz, 10);
  k.cyl(0, 0, F + 1.45, F + 1.95, 0.33, 0.36, bz, 10);         // chest and shoulders
  k.sphere(0, 0, F + 1.95, 0.36, bz, 10, 4);
  for (const s of [-1, 1]) k.taper(s * 0.36, -0.08, F + 1.05, F + 1.9, 0.16, 0.2, 0.2, 0.22, bz);   // arms in the sleeves
  k.cyl(0, -0.02, F + 2.08, F + 2.2, 0.1, 0.1, bz, 6);          // neck
  k.sphere(0, -0.03, F + 2.33, 0.17, bz, 8, 6);                // head
  k.cyl(0, -0.03, F + 2.42, F + 2.7, 0.17, 0.18, bz, 8);       // the cap
  for (const s of [-1, 1]) {                                   // two bronze figures at the foot of the pedestal
    k.taper(s * 1.25, -0.2, P + 0.9, P + 1.9, 0.7, 0.85, 0.48, 0.48, bz);
    k.sphere(s * 1.25, -0.25, P + 2.12, 0.22, bz, 7, 5);
  }
  // the parapet at the top of the steps: two short square piers, the bronze emblem between them
  for (const s of [-1, 1]) {
    k.box(s * 2.5 - 0.45, s * 2.5 + 0.45, -2.75, -1.85, P, P + 1.35, st);
    k.box(s * 2.5 - 0.55, s * 2.5 + 0.55, -2.85, -1.75, P + 1.35, P + 1.5, sh);
  }
  k.box(-2.05, 2.05, -2.6, -2.0, P, P + 0.75, st);
  k.frame(0, -2.6, 180, () => {                                // on the parapet's face towards the building
    k.panel(0, 0.8, P + 0.15, P + 0.55, bz, 0.1);                                        // the emblem: a round-topped medallion
    for (const s of [-1, 1]) k.box(s * 0.45, s * 1.6, 0, 0.08, P + 0.36, P + 0.6, bz);   // scrolls either side
  });
}

// The dressing around the Main Building, in its own frame: bare tan sand from the arcade steps
// to the memorial (no lawn, no flower beds: the photos show a bare sand forecourt), a stone apron
// at the porch, the memorial and the araucarias.
export function buildDressing(d, C0, data, toLocal) {
  const C = colours(C0), Y = GROUND_Y, sand = C.forecourt || C.sand;
  const st = toLocal(STATUE);
  const front = [[-45.2, 8.6], [47, 8.6], [47, 20.5], [-45.2, 20.5]];
  const court = data.areas.find((x) => x.id === FORECOURT_AREA);
  const courtRing = court && court.ring.length >= 4 ? court.ring.map(toLocal) : null;
  // a laid edge (0.6 m, a shade darker) round the sand, under it, so only the outer rim shows
  if (C.forecourtKerb) for (const r of [front, courtRing]) if (r) kerb(d, r, 0.6, Y - 0.015, C.forecourtKerb);
  d.poly(front.map(([u, v]) => [u, v, Y]), sand, [0, 14, -1]);
  if (courtRing) d.flat(courtRing, Y, sand);
  else d.poly([[st[0] - 35, 20, Y], [st[0] + 35, 20, Y], [st[0] + 35, st[1] - 4, Y], [st[0] - 35, st[1] - 4, Y]], sand, [st[0], 30, -1]);
  d.poly([[AX - 3.6, PORCH_APRON[0], Y + 0.02], [AX + 3.6, PORCH_APRON[0], Y + 0.02], [AX + 3.6, PORCH_APRON[1], Y + 0.02], [AX - 3.6, PORCH_APRON[1], Y + 0.02]], C.forecourtPave || C.stoneLight, [AX, 14, -1]);
  d.pattern(C.memorial || C.stoneLight, PAT.ashlar).pattern(C.memorialShade || C.stoneShade, PAT.ashlar);
  d.frame(st[0], st[1], 0, () => buildMemorial(d, C));
  // at both ends of the facade (ref/landmarks.md §1), beyond the end pavilions, not in front of the arcade
  araucaria(d, C, -51, 4, 25); araucaria(d, C, 53, 4, 23);
  araucaria(d, C, st[0] - 33, st[1] + 4, 26); araucaria(d, C, st[0] + 33, st[1] + 4, 27);   // flanking the memorial garden
}
