// Mess C and Mess D (OSM w696136995), between the New Boys Hostel and the New Girls Hostel.
// Seen in a video (looked at, not kept): "IISc Hostel Rooms and Mess Food Tour" (youtube
// OvHl0saZ7YQ, 2020). It says D mess is the ground floor and C mess the first floor, and shows:
// two dining halls one above the other, each a wide room with a row of windows with upright
// grilles down both long sides; cream plaster; a stair with steel rails; on the first floor a
// lobby whose timber-and-glass lattice doors open on a balcony with a dark steel railing, a
// band of high glazing over the doors. From that balcony the New Boys Hostel's granite-clad
// wing is on the left and the girls' hostel on the right, with a lawn, a paved path and long
// cycle stands below: so the balcony and the entrance under it face north. The architect's
// scale model of the three buildings, shown in the same video, has the mess as a two-storey
// hall in front and a taller block behind it.
// The aerial (looked at, not traced, good to about 3 m) agrees: a wide hall under a flat
// terracotta roof at the north, a taller block across the south (it throws a shadow on the hall
// roof) with solar panels, water tanks and a pale stair head, a white frame of six bays over
// the north face (drawn as the pergola over the balcony), and a striped open pergola along the
// west side. The plan is redrawn from it: the OSM outline takes in the west pergola as building.
// Assumed: the outside wall colour (cream, as inside and as on the two hostels built with it;
// only a sliver of the outside was seen), three storeys for the south block (from its shadow),
// its windows, the look of the ground-floor entrance, and that the balcony is under the frame.
// Not in the map yet: models.html?m=mess-cd.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, stone, shell, windows, solar, wood, offsetRing } from './parts.js';

const M = { id: 'w696136995', origin: [-242.5, -513.04] };
const FRAME = [-278, -552, -208, -462];
const HALL = [[-259, -515], [-222, -515], [-222, -481.5], [-243.5, -481.5], [-243.5, -477], [-259, -477]];   // the two dining halls (aerial)
const SOUTH = [[-258, -535.5], [-224.5, -537.2], [-223.5, -515], [-257, -514.5]];                            // the taller block (aerial)
const PORCH = [-243, -236.5, -481.5];                 // x0, x1 and the wall's y: entrance, balcony over it, pergola on top
const PERGOLA = [-262.5, -511, -259, -490];           // the open pergola on the west side
const FL = 3.9, FLS = 3.5;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  stone(k, C.granite);
  const hall = HALL.map(toLocal), south = SOUTH.map(toLocal);
  const o = { fl: FL, floors: 2, wall: C.cream, parapet: C.trim, trim: C.trim, roof: C.tile, glass: C.glass, frame: C.frame, pitch: 3.7, w: 2.0, hh: 1.7, sill: 0.9, shade: 0.45, minLen: 6 };
  const os = { ...o, fl: FLS, floors: 3, pitch: 3.6, w: 1.4, hh: 1.35, sill: 1.0 };
  k.prism(offsetRing(hall, 0.4), 0, 0.3, C.granite);
  k.prism(offsetRing(south, 0.4), 0, 0.3, C.granite);
  let top = 0, top2 = 0;
  k.lift(0.3, () => {
    top = 0.3 + shell(k, hall, [], o);
    windows(k, hall, o);
    top2 = 0.3 + shell(k, south, [], os);
    windows(k, south, os);
  });
  // the south block's roof: solar rows, the pale stair head, water tanks
  solar(k, south, [], top2, C.solar);
  const [su, sv] = toLocal([-237, -517.5]);
  k.box(su - 3, su + 3, sv - 2, sv + 2, top2, top2 + 2.8, C.trim);
  k.box(su - 3.2, su + 3.2, sv - 2.2, sv + 2.2, top2 + 2.8, top2 + 3.0, C.concrete);
  if (k.lod) for (const p of [[-248, -517.5], [-230, -531]]) { const [u, v] = toLocal(p); k.cyl(u, v, top2 + 0.2, top2 + 1.6, 0.8, 0.8, C.tank, 10); }

  // north face: the entrance, the first-floor balcony over it, the pergola frame on top
  const [pu0, pv] = toLocal([PORCH[0], PORCH[2]]), pu1 = toLocal([PORCH[1], PORCH[2]])[0], pw = pu1 - pu0, D = 2.6;
  k.frame(pu0, pv, 0, () => {
    k.box(-0.6, pw + 0.6, 0, D + 0.9, 0, 0.3, C.granite);                                           // landing
    for (let s = 0; s < 2; s++) k.box(-0.6, pw + 0.6, D + 0.9 + s * 0.35, D + 1.25 + s * 0.35, 0, 0.2 - s * 0.1, C.granite);
    for (const u of [0.2, pw - 0.2]) k.box(u - 0.25, u + 0.25, D - 0.5, D, 0.3, top + 0.2, C.cream);    // two piers, full height
    k.box(-0.1, pw + 0.1, 0, D + 0.1, 0.3 + FL - 0.2, 0.3 + FL + 0.05, C.trim);                       // balcony slab
    k.box(0.5, pw - 0.5, -0.03, 0.06, 0.3, 0.3 + 2.5, C.door);                                        // ground-floor doors (timber lattice)
    k.box(0.5, pw - 0.5, -0.03, 0.06, 0.3 + FL, 0.3 + FL + 2.4, C.door);                              // first-floor doors on the balcony
    k.box(0.5, pw - 0.5, -0.03, 0.05, 0.3 + FL + 2.55, 0.3 + FL + 3.3, C.glass);                      // high glazing over them
    if (k.lod) {
      for (const h of [0.3, 0.3 + FL]) for (let u = 1.0; u < pw - 0.6; u += 1.25) k.box(u, u + 0.85, 0.06, 0.08, h + 0.25, h + 2.2, C.glass);   // glass panes in the doors
      const r = 0.3 + FL + 0.05;                                                                    // the dark steel railing
      k.box(0.45, pw - 0.45, D - 0.08, D - 0.02, r + 0.98, r + 1.05, C.rail);
      k.box(0.45, pw - 0.45, D - 0.08, D - 0.02, r + 0.1, r + 0.14, C.rail);
      if (k.lod > 1) for (let u = 0.6; u < pw - 0.45; u += 0.3) k.box(u - 0.02, u + 0.02, D - 0.07, D - 0.03, r + 0.1, r + 1.0, C.rail);
    } else k.box(0.45, pw - 0.45, D - 0.08, D - 0.02, 0.3 + FL + 0.1, 0.3 + FL + 1.05, C.rail);
    // the white frame over it (aerial: three bays by two, half over the roof)
    const h = top + 0.2;
    for (let i = 0; i <= 3; i++) k.box(i * pw / 3 - 0.12, i * pw / 3 + 0.12, -D, D, h, h + 0.35, C.trim);
    for (const v of [-D, 0, D]) k.box(-0.12, pw + 0.12, v - 0.12, v + 0.12, h, h + 0.35, C.trim);
    if (k.lod) for (const u of [0, pw]) k.box(u - 0.15, u + 0.15, -D - 0.15, -D + 0.15, top, h, C.trim);
  });

  // the open pergola along the west side: posts and cross beams
  const [gu0, gv0] = toLocal([PERGOLA[0], PERGOLA[1]]), [gu1, gv1] = toLocal([PERGOLA[2], PERGOLA[3]]);
  k.flat([[gu0, gv0], [gu1, gv0], [gu1, gv1], [gu0, gv1]], 0.04, C.paver);
  if (k.lod) {
    for (let v = gv0; v <= gv1 + 0.01; v += (gv1 - gv0) / (k.lod > 1 ? 12 : 6)) k.box(gu0 - 0.2, gu1, v - 0.1, v + 0.1, 3.0, 3.25, C.trim);
    for (const v of [gv0, (gv0 + gv1) / 2, gv1]) k.box(gu0 - 0.15, gu0 + 0.15, v - 0.15, v + 0.15, 0, 3.0, C.trim);
    k.box(gu0 - 0.12, gu0 + 0.12, gv0, gv1, 2.75, 3.0, C.trim);
  }

  // in front (north): the paved path to the door between long cycle stands, lawn either side
  const pm = (pu0 + pu1) / 2, f0 = pv + D + 1.6, f1 = pv + 19;
  k.flat([[pm - 16, f0], [pm + 18, f0], [pm + 18, f1], [pm - 16, f1]], 0.02, C.lawn);
  k.flat([[pm - 2.2, f0 - 0.4], [pm + 2.2, f0 - 0.4], [pm + 2.2, f1], [pm - 2.2, f1]], 0.04, C.paver);
  if (!k.study && k.lod) for (const du of [-3.1, 3.1]) for (let v = f0 + 1.5; v < f1 - 1; v += 1.1) k.box(pm + du - 0.8, pm + du + 0.8, v - 0.04, v + 0.04, 0.45, 0.95, C.rail);

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [hall, south, [[gu0 - 1, gv0], [gu1, gv0], [gu1, gv1], [gu0 - 1, gv1]], [[pm - 16, f0 - 3], [pm + 18, f0 - 3], [pm + 18, f1], [pm - 16, f1]]], [], C, { seed: 307 });
}

export default { basis: 'pictures', id: M.id, name: 'Mess C and Mess D', origin: M.origin, deg: 0, build };
