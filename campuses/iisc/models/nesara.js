// Nesara, the restaurant by the hostels (OSM w407212192), "Multi-Cuisine Family Dining & Garden
// Restaurant" on its board; said to be one of the old Common Dining Hall's two dining wings
// (the other is Kabini canteen).
// Seen (looked at, nothing kept):
// - Video "IISc Canteen | ... Sarvam-Nesara-Kabini" (youtube DpyfFHXyTLs, 2023): an outside wall
//   of plain grey-beige plaster with the name on a white board (green letters) and a small
//   square recess below it; inside, one tall hall with a flat false ceiling, square piers clad
//   in red brick and dark panels, big upright windows along one side, timber doors. Nothing in
//   it shows the whole outside, a second floor or the door from outside.
// - The aerial (not traced): a pale flat concrete roof over the east 25 m of the outline, the
//   west part under trees; pale paving from the middle of the south face down to the Hostel
//   Office.
// One storey, drawn tall (4.2 m): the hall seen inside is a single high room; the map's two is
// an estimate. The outline is kept.
// Assumed: that the board and the door are on the south face where the paving meets it (the
// video does not show which wall the board is on); the window rhythm outside; the west part.
// Not in the map yet: models.html?m=nesara.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, stone, shell, windows, wood, offsetRing } from './parts.js';

const FRAME = [-110, -490, -44, -448];
const DOOR_X = -75;                                  // where the paving meets the south face (aerial)
const COURT = [[-81, -477], [-69, -477.4], [-68, -486], [-80, -486]];
const FL = 4.2;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const wall = C0.nesaraWall || '#d6cdbb', green = C0.nesaraSign || '#3f8f5a';
  stone(k, C.granite);
  const fp = b.footprint.map(toLocal), court = COURT.map(toLocal);
  const o = { fl: FL, floors: 1, wall, trim: C.trim, roof: C.concrete, parapet: C.trim, glass: C.glass, frame: C.frame, pitch: 4.2, w: 2.0, hh: 2.1, sill: 0.9, shade: 0.45 };
  const du = toLocal([DOOR_X, 0])[0];
  k.prism(offsetRing(fp, 0.4), 0, 0.3, C.granite);
  k.flat(court, 0.04, C.paver);
  k.lift(0.3, () => {
    shell(k, fp, [], o);
    windows(k, fp, { ...o, skip: (i, len) => len > 30 && fp[i][1] + fp[(i + 1) % 4][1] < 0 });   // the south face is drawn below
    k.edges(fp, (len, i) => {
      if (!(len > 30 && fp[i][1] + fp[(i + 1) % 4][1] < 0)) return;      // the long south face
      const at = Math.max(6, Math.min(len - 6, Math.max(fp[i][0], fp[(i + 1) % 4][0]) - du));   // u runs west from the east end
      for (let u = 2.6; u < len - 2; u += 4.2) if (Math.abs(u - at) > 5.5) k.box(u - 1.0, u + 1.0, -0.02, 0.05, 0.9, 3.0, C.glass);
      // the door: steps, timber doors, a slab on two piers
      k.box(at - 2.4, at + 2.4, 0, 2.4, -0.3, 0, C.granite);
      k.box(at - 2.4, at + 2.4, 2.4, 2.8, -0.3, -0.15, C.granite);
      k.box(at - 1.1, at + 1.1, -0.04, 0.07, 0, 2.5, C.door);
      k.box(at - 2.6, at + 2.6, 0, 2.5, 3.0, 3.22, C.trim);
      for (const s of [-1, 1]) k.box(at + s * 2.2 - 0.18, at + s * 2.2 + 0.18, 2.0, 2.36, 0, 3.0, wall);
      // the name board on the plain wall beside it, the square recess below
      k.box(at + 2.9, at + 5.3, 0.02, 0.1, 2.1, 3.1, C.trim);
      if (k.lod) { k.box(at + 3.2, at + 5.0, 0.1, 0.12, 2.5, 2.75, green); k.box(at + 3.7, at + 4.5, -0.03, 0.04, 0.8, 1.6, C.concrete); }
    });
  });
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp, court], [[...toLocal([DOOR_X, -484]), 13], [...toLocal([DOOR_X - 12, -481]), 7], [...toLocal([DOOR_X + 12, -481]), 7]], C, { seed: 317 });
}

export default { basis: 'pictures', id: 'w407212192', name: 'Nesara', origin: [-77.49, -468.52], deg: 0, build };
