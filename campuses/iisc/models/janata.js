// Janata Bazaar (OSM w346807644): the small shop block among the staff houses.
// The aerial (looked at, not traced) shows a square tan flat roof round a small open court at
// its south-east corner, about 16 m across, a little smaller than the OSM outline.
// No photo of its faces was found: one storey, cream walls and shop fronts on the side facing
// the road are assumed. Open Buildings sees little under the trees.
// Not in the map yet: models.html?m=janata.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, wood, offsetRing } from './parts.js';

const J = { id: 'w346807644', origin: [161, 374] };
const COURT = [[163.5, 371], [168, 373.5], [165.8, 377.6], [161.3, 375.1]];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), fp = b.footprint.map(toLocal), court = COURT.map(toLocal);
  const o = { fl: 3.6, floors: 1, wall: C.cream, trim: C.trim, roof: C.flatRoof };
  k.prism(offsetRing(fp, 0.5), 0, 0.3, C.concrete, [court]);
  k.flat(court, 0.05, C.pave);
  k.lift(0.3, () => {
    shell(k, fp, [court], o);
    k.edges(fp, (len, i) => {
      if (i !== 0 && i !== 3) { if (k.lod) for (let u = 2.5; u < len - 2; u += 4) k.box(u - 0.6, u + 0.6, -0.02, 0.05, 1.3, 2.4, C.glass); return; }
      const n = Math.max(2, Math.round(len / 4)), p = len / n;                  // shop fronts: shutters, a long sunshade, boards
      for (let j = 0; j < n; j++) { k.box(j * p + 0.4, (j + 1) * p - 0.4, -0.02, 0.05, 0, 2.6, j % 2 ? C.shutter : C.glass); if (k.lod) k.box(j * p + 0.5, (j + 1) * p - 0.5, 0.05, 0.12, 2.75, 3.2, j % 2 ? C.sign : C.trim); }
      k.box(0, len, 0, 1.3, 2.62, 2.74, C.trim);
    });
  });
  wood(k, [-34, -34, 34, 34], [offsetRing(fp, 4)], [], C, { seed: 163 });
}

export default { basis: 'aerial', id: J.id, name: 'Janata Bazaar', origin: J.origin, deg: 0, build };
