// Postdoc Block, the northern of the two towers by the Centenary Visitors House (OSM
// w1293934460; the southern, w1293934461, is postdoc2.js with the same builder).
// Evidence in ref/models.md. Height from OSM (28 m) and Open Buildings; nine storeys assumed.
// The aerial (looked at, not traced) shows each tower as three stepped blocks leaning far over,
// so tall: pale roofs with solar panels and plant, long white fin walls running out past the
// east side, and dark glazed faces on the west. No photo of the faces was found: the bands of
// windows and balconies are assumed.
// Not in the map yet: models.html?m=postdoc.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, solar, wood, offsetRing, bounds } from './parts.js';

export const FL = 3.1, FLOORS = 9;

export function buildPostdoc(k, C0, b, toLocal, seed) {
  const C = hostelColours(C0), fp = b.footprint.map(toLocal);
  const o = { fl: FL, floors: FLOORS, wall: C.modern, trim: C.trim, roof: C.whiteRoof, par: 1.0 };
  const top = shell(k, fp, [], o);
  // every long face: dark window bands floor by floor, a balcony slab under each
  k.edges(fp, (len) => {
    if (len < 6) return;
    for (let f = 0; f < FLOORS; f++) {
      const h = f * FL;
      k.box(0.7, len - 0.7, -0.02, 0.06, h + 0.9, h + 2.5, C.darkGlass);
      if (k.lod && f) k.box(0.4, len - 0.4, 0, 0.9, h - 0.12, h + 0.05, C.trim);
      if (k.lod > 1 && f) k.box(0.4, len - 0.4, 0.84, 0.9, h + 0.05, h + 1.0, C.rail);
      if (k.lod) for (let u = 0.7 + 3.4; u < len - 0.7; u += 3.4) k.box(u - 0.12, u + 0.12, -0.02, 0.1, h + 0.9, h + 2.5, C.modern);
    }
  });
  // the white fin walls: tall blades standing proud of the short faces
  k.edges(fp, (len) => { if (len >= 6 || len < 1.5) return; k.box(-0.15, 0.2, -0.3, 2.2, 0, top + 1.6, C.trim); });
  solar(k, fp, [], top, C.solar);
  const [u0, v0, u1, v1] = bounds(fp);
  wood(k, [u0 - 28, v0 - 28, u1 + 28, v1 + 28], [offsetRing(fp, 6)], [], C, { seed, step: 14 });
}

export default { basis: 'aerial', id: 'w1293934460', name: 'Postdoc Block (north)', origin: [598, 688], deg: 0, build: (k, C0, b, toLocal) => buildPostdoc(k, C0, b, toLocal, 131) };
